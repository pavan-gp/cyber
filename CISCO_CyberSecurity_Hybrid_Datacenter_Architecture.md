# CISCO VIRTUAL INTERNSHIP 2026
## Cyber Security Engineering & Architecture Report
### Design of a Secure, Scalable Hybrid Data Center and Cloud Network Architecture

---

## Executive Summary

As enterprise educational institutions evolve into modern digital campuses, application architectures have fundamentally transitioned from monolithic on-premises systems to distributed **Hybrid Multi-Cloud** models. Workloads are split across private on-premises data centers (e.g., Red Hat OpenShift, VMware private cloud) and public cloud providers (e.g., Amazon Web Services / Microsoft Azure / Google Cloud Platform with EKS, AKS, GKE). 

This architectural blueprint outlines a defense-in-depth, Zero-Trust Hybrid Network Security Architecture designed for the college IT department. It satisfies five core design pillars:
1. **Deterministic Network Segmentation & Blast Radius Containment** (Micro-segmentation, Multi-Tier VPCs, Hub-and-Spoke Transit Gateway, East-West L7 Firewalls).
2. **Comprehensive Identity & Access Management (IAM)** (Enterprise IdP Federation, Contextual Phishing-Resistant MFA, Workload Identity / IRSA, Least Privilege RBAC/ABAC).
3. **Container & Cloud-Native Security** (Kubernetes Network Policies, Service Mesh mTLS, eBPF telemetry, automated CI/CD posture scanning, secret management).
4. **Resilient Hybrid Interconnectivity & Ingress/Egress Inspection** (Redundant Direct Connect with IPsec failover, Cisco Secure Firewall FTD clustering, centralized egress filtering).
5. **Secure Remote & Campus Faculty Access** (Zero Trust Network Access [ZTNA] via Cisco Secure Access / Duo, Device Posture Assessment, App-level least privilege).

---

## 1. High-Level Architecture Overview

```mermaid
flowchart TB
    subgraph RemoteFaculty["Faculty & Remote Users"]
        FacultyLaptop["Faculty / Researcher Workstation"]
        DuoMFA["Cisco Duo / Enterprise IdP (SSO + MFA + Posture)"]
        FacultyLaptop -->|Device Posture Check| DuoMFA
    end

    subgraph SASE_ZTNA["Secure Edge / SASE / ZTNA Layer"]
        ZTNA["Cisco Secure Access / ZTNA Gateway (Zero Trust Broker)"]
        DuoMFA -->|Contextual SAML Token| ZTNA
    end

    subgraph CloudVPC["Public Cloud Architecture (AWS / GCP / Azure)"]
        subgraph HubVPC["Inspection & Transit Hub (VPC)"]
            TGW["AWS Transit Gateway / Cloud WAN"]
            NGFW_Cloud["Cisco Secure Firewall (FTD / NGFW Cluster)"]
            WAF["AWS WAF / Cloud Ingress Gateway"]
            TGW <--> NGFW_Cloud
            WAF --> TGW
        end

        subgraph SpokeVPC1["App VPC - Teaching Tools (EKS / ECS)"]
            ALB1["Internal Ingress ALB"]
            K8s_Pods1["EKS Pods (Teaching Microservices)"]
            DB1["RDS PostgreSQL (Encrypted & Isolated)"]
            ALB1 --> K8s_Pods1 --> DB1
        end

        subgraph SpokeVPC2["App VPC - Research Repositories (Sensitive)"]
            ALB2["Internal Ingress ALB"]
            K8s_Pods2["EKS Pods (Research Compute)"]
            S3_Research["Encrypted S3 / EBS Data Vault (KMS Keys)"]
            ALB2 --> K8s_Pods2 --> S3_Research
        end

        TGW <--> SpokeVPC1
        TGW <--> SpokeVPC2
    end

    subgraph OnPremDC["Enterprise On-Premises Private Data Center"]
        subgraph OnPremBorder["Border & Perimeter Security"]
            CiscoCore["Cisco ACI / Nexus 9000 Spine-Leaf Fabric"]
            CiscoFTD_DC["Cisco Secure Firewall ASA/FTD (Perimeter)"]
            DirectConnectRouter["Cisco ASR 1000 / Edge Direct Connect Router"]
        end

        subgraph OnPremWorkloads["Private Datacenter Workloads"]
            OpenShiftCluster["OpenShift / Kubernetes Cluster (Legacy & Core DBs)"]
            EnterpriseStorage["On-Prem SAN / Active Directory / Research Storage"]
            OpenShiftCluster <--> EnterpriseStorage
        end

        DirectConnectRouter <--> CiscoFTD_DC <--> CiscoCore <--> OnPremWorkloads
    end

    ZTNA -->|Encrypted ZTNA Tunnel (App-Specific)| TGW
    ZTNA -->|Encrypted ZTNA Tunnel (App-Specific)| CiscoFTD_DC

    DirectConnectRouter <===>|AWS Direct Connect + MACsec / IPsec VPN Failover| TGW
```

---

## 2. Hybrid Interconnect & Network Foundation

To ensure resilient and high-throughput communication between the on-premises data center and public cloud VPCs without exposing internal traffic to the public Internet:

### 2.1 Hybrid Connectivity Matrix
* **Primary Interconnect**: Dedicated **AWS Direct Connect (DX)** / **Azure ExpressRoute** (10 Gbps) terminate on a dedicated **Cisco ASR 1000 Series Router** at the data center meet-me room, mapped into an AWS Transit Gateway (TGW) Direct Connect Gateway (DXGW).
* **Link-Level Encryption**: IEEE 802.1AE **MACsec** enabled over Direct Connect point-to-point links for wire-rate hardware encryption.
* **Secondary / Backup Interconnect**: Dynamic Route-based **IPsec VPN (BGP over IPsec)** establishing dual active-active tunnels into the AWS Transit Gateway as an automated failover path with 99.99% SLA.
* **BGP Routing & Traffic Engineering**: BGP AS-Path prepending and Local Preference ensure Direct Connect remains the preferred deterministic path, with BFD (Bidirectional Forwarding Detection) enabling sub-second convergence during link impairment.

---

## 3. Network Segmentation & VPC Architecture

A multi-tier, compartmentalized VPC architecture prevents lateral attack movement and isolates distinct workload domains.

```mermaid
flowchart LR
    subgraph HubVPC["Inspection & Transit Hub VPC"]
        TGW_Attach["Transit Gateway Attachment"]
        GWLB["AWS Gateway Load Balancer"]
        FTD_Pool["Cisco Secure Firewall Pool (Auto-scaled)"]
        TGW_Attach --> GWLB --> FTD_Pool
    end

    subgraph Spoke_Teaching["Teaching Tools Spoke VPC"]
        direction TB
        Subnet_Web1["Public/Ingress Subnet (ALB + WAF)"]
        Subnet_App1["Private App Subnet (EKS Worker Nodes)"]
        Subnet_DB1["Isolated DB Subnet (RDS / Aurora)"]
        Subnet_Web1 --> Subnet_App1 --> Subnet_DB1
    end

    subgraph Spoke_Research["Research Spoke VPC (High Security)"]
        direction TB
        Subnet_App2["Private App Subnet (EKS Nodes + Calico)"]
        Subnet_Storage2["Isolated Data Subnet (No Internet Route)"]
        Subnet_App2 --> Subnet_Storage2
    end

    HubVPC <-->|Inspected Route Table| Spoke_Teaching
    HubVPC <-->|Inspected Route Table| Spoke_Research
```

### 3.1 Tiered VPC Subnet Design Pattern
Every spoke VPC utilizes strict subnet tiers across at least three Availability Zones (AZs):
1. **Public / Ingress Load Balancer Tier (`/24`)**:
   - Contains only AWS Application Load Balancers (ALBs) with AWS WAF attached.
   - No direct compute workloads reside here.
2. **Private Application Tier (`/22`)**:
   - Houses Kubernetes (EKS/OpenShift) worker nodes and microservice pods.
   - Non-routable from the public Internet; egress goes through NAT Gateways via the Transit Hub.
3. **Isolated Database / Data Tier (`/24`)**:
   - Houses Amazon RDS / Aurora, DocumentDB, and Redis caching clusters.
   - **Zero Internet routing**: Route tables have no `0.0.0.0/0` route; accessible *only* from the specific App Subnets via explicit Security Groups.
4. **VPC Endpoints / PrivateLink Tier (`/26`)**:
   - Interface endpoints for AWS Systems Manager (SSM), S3, ECR, KMS, and CloudWatch. All API calls to cloud services remain inside the private AWS network fabric.

### 3.2 Transit Hub & East-West Traffic Inspection
* **Hub-and-Spoke Topology with AWS Transit Gateway (TGW)**: Spokes are isolated from one another by default using TGW Route Tables. Spoke-A cannot communicate directly with Spoke-B without transiting the **Inspection Hub VPC**.
* **AWS Gateway Load Balancer (GWLB) & Cisco Secure Firewall (FTD)**:
  - All Inter-VPC and Hybrid (Cloud-to-Data Center) traffic routes through the GWLB to a scalable pool of Cisco Secure Firewalls.
  - Performs deep packet inspection (DPI), Snort 3 IPS (Intrusion Prevention), TLS decryption/inspection, and advanced malware analysis.

---

## 4. Security Groups & Micro-Segmentation Rules

Security Groups (SGs) act as stateful virtual firewalls at the Elastic Network Interface (ENI) level. To eliminate permissive rules (e.g., `0.0.0.0/0` or `10.0.0.0/8` open ports), Security Groups are chained using **Reference-Based Security Group Rules** (referencing Security Group IDs instead of IP CIDR ranges).

### 4.1 Security Group Specification Matrix

| Security Group Name | Attached Resource | Direction | Protocol / Port | Allowed Source / Destination | Purpose / Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `sg-alb-external-teaching` | Public ALB (Teaching) | Inbound | TCP 443 (HTTPS) | `0.0.0.0/0` (via CloudFront/WAF) | Secure HTTPS entry point for faculty/students |
| | | Outbound | TCP 8080/8443 | `sg-k8s-app-teaching` | Forward requests to application pods |
| `sg-k8s-app-teaching` | EKS Worker Nodes (Teaching) | Inbound | TCP 8080/8443 | `sg-alb-external-teaching` | Only accept traffic originating from verified ALB |
| | | Outbound | TCP 5432 (PostgreSQL) | `sg-rds-db-teaching` | Queries to dedicated database tier |
| | | Outbound | TCP 443 | `sg-vpc-endpoints` | Internal access to S3, KMS, ECR |
| `sg-rds-db-teaching` | RDS DB Instance (Teaching) | Inbound | TCP 5432 | `sg-k8s-app-teaching` | Strict database access: Only teaching App tier |
| | | Outbound | None (Drop All) | Drop All | Database cannot initiate outbound traffic |
| `sg-k8s-app-research` | EKS Nodes (Research) | Inbound | TCP 443 | `sg-ztna-gateway` | Accessible ONLY via ZTNA client authentication |
| | | Outbound | TCP 443 / 2049 | On-Prem Core Storage (`172.16.50.0/24`) | Hybrid secure file replication over DX |
| `sg-rds-db-research` | Research DB Cluster | Inbound | TCP 3306 / 5432 | `sg-k8s-app-research` | Zero-access from any other VPC or Internet |

---

## 5. Kubernetes & Container Security Architecture

Modern hybrid workloads leverage **Red Hat OpenShift** on-premises and **Amazon EKS** in the cloud. We enforce end-to-end container security from build time to runtime.

```mermaid
flowchart TD
    subgraph K8s_Cluster["Kubernetes Cluster Boundary (EKS / OpenShift)"]
        subgraph Namespace_Teaching["Namespace: teaching-apps"]
            Pod_Web["Frontend Pod"]
            Pod_API["Backend API Pod"]
            Pod_Web -->|mTLS (Istio)| Pod_API
        end

        subgraph Namespace_Research["Namespace: research-repos (Isolated)"]
            Pod_ResearchAPI["Research Worker Pod"]
            Calico["Calico NetworkPolicy: Deny Inbound from all other Namespaces"]
            Calico -.-> Pod_ResearchAPI
        end

        subgraph AdmissionControl["Platform Governance"]
            OPA["Open Policy Agent (OPA) / Gatekeeper"]
            IRSA["AWS IRSA / OIDC Workload Identity Provider"]
        end
    end

    Pod_ResearchAPI -->|IAM Role Assumption (No static keys)| IRSA
```

### 5.1 Kubernetes Micro-segmentation (Calico & NetworkPolicies)
1. **Default-Deny All**: Every namespace starts with a default deny rule for all Ingress and Egress traffic.
2. **Strict Explicit Allow Policies**: Only explicitly labeled microservice pods can communicate over designated ports.
3. **Namespace Isolation**: `research-repos` namespace denies all ingress from any other namespace (`teaching-apps`, `default`, etc.).

---

## 6. Identity & Access Management (IAM) & Zero Trust

IAM serves as the new perimeter. Our model unifies human identities (Faculty, Admins, Students) and machine identities (Pods, Microservices, CI/CD pipelines).

```mermaid
sequenceDiagram
    autonumber
    actor Faculty as Faculty Member (Remote/Campus)
    participant Client as Cisco Secure Client (ZTNA)
    participant IdP as Central IdP (Okta / Entra ID + Cisco Duo)
    participant Gateway as Cisco Secure Access Broker
    participant App as Hybrid Research Repository (EKS / On-Prem)

    Faculty->>Client: Access research.university.edu
    Client->>IdP: Authenticate (Federated SSO)
    IdP->>Faculty: Prompt Phishing-Resistant FIDO2/WebAuthn MFA
    Faculty-->>IdP: Biometric Touch / Security Key Verified
    IdP->>Client: Posture Check (OS patch, Antivirus, MDM cert)
    IdP->>Gateway: Issue Contextual, Scoped SAML/OIDC Assertion
    Gateway->>Gateway: Evaluate ABAC Policy (Role == Faculty, Device == Compliant)
    Gateway->>App: Micro-tunnel opened directly to target port (No broad network access)
    App-->>Faculty: Secure Application Session Delivered
```

---

## 7. Faculty Secure Remote & Hybrid Access (ZTNA)

Traditional "Full-Tunnel VPNs" represent a critical security vulnerability: once a remote laptop is authenticated, it obtains broad IP-level access to the entire subnet, allowing malware or ransomware to traverse laterally.

### 7.1 Transitioning from Legacy VPN to Zero Trust Network Access (ZTNA)
We implement **Cisco Secure Access (ZTNA)** and **Cisco AnyConnect / Secure Client**:

| Dimension | Legacy Full-Tunnel VPN | Zero Trust Network Access (ZTNA Architecture) |
| :--- | :--- | :--- |
| **Trust Model** | "Authenticate once, trust entire network" | "Never Trust, Always Verify" per-application basis |
| **Network Visibility** | User laptop receives IP on the internal subnet; can scan/ping other servers | User never joins the physical/virtual network; proxy connects strictly to application port |
| **Lateral Movement** | **High Risk**: Compromised laptop can attack on-prem DBs and Cloud VPCs | **Zero Lateral Risk**: User cannot access or discover any resource other than authorized apps |
| **Context Verification** | Checked only at initial login | Continuously evaluated; session revoked if device posture fails |
| **Traffic Optimization** | Hairpins all traffic through campus DC | Split-tunneling with direct-to-cloud secure proxy, minimizing bandwidth latency |

---

## 8. Blast Radius Containment & Lateral Movement Mitigation

```mermaid
flowchart TD
    Compromise["Scenario: Compromised Web Pod (CVE Exploit)"]
    
    subgraph Layer1["Containment Layer 1: Pod / Node Level"]
        L1_1["Read-Only Container Filesystem"]
        L1_2["Non-Root User (UID 10001)"]
        L1_3["AppArmor / Seccomp Profile Blocks Kernel Escalation"]
    end

    subgraph Layer2["Containment Layer 2: Kubernetes Network"]
        L2_1["Calico NetworkPolicy Blocks Access to Other Namespaces"]
        L2_2["mTLS Required (Attacker has no SPIFFE Cert)"]
    end

    subgraph Layer3["Containment Layer 3: VPC & Network Tier"]
        L3_1["Security Group Blocks Lateral Ingress to Other Nodes"]
        L3_2["Isolated DB Subnet Drops Unauthorized Ingress"]
    end

    subgraph Layer4["Containment Layer 4: Hybrid & Cloud Perimeter"]
        L4_1["TGW Isolation Tables Block Spoke-to-Spoke Routing"]
        L4_2["Cisco FTD IPS Detects & Drops C2 Outbound Beaconing"]
    end

    Compromise --> Layer1 --> Layer2 --> Layer3 --> Layer4
```

---

## 9. Balancing Simplicity, Security, and Scale

1. **Infrastructure as Code (IaC) with Security Guardrails**:
   - Network topology, subnets, VPCs, and Security Groups are version-controlled in Terraform.
   - Pre-commit scanning via **Checkov** and **tfsec** blocks overly permissive rules before deployment.
2. **GitOps-driven Kubernetes Deployments (ArgoCD)**:
   - Cluster configuration is synchronized declaratively. Manual drift is automatically reverted.
3. **Unified Observability & Cisco XDR Integration**:
   - Aggregates VPC Flow Logs, AWS CloudTrail, Cisco Duo authentication logs, and Cisco FTD telemetry into a centralized **Cisco XDR** / SIEM dashboard.

---

## 10. Summary Matrix: Requirements vs. Architectural Solution

| Challenge / Requirement | Architectural Solution | Technology Stack |
| :--- | :--- | :--- |
| **Hybrid Cloud Interconnectivity** | Resilient 10G Direct Connect with MACsec + Active-Active BGP IPsec VPN backup | AWS Direct Connect, Cisco ASR 1000, Cisco TGW |
| **Identity & Access Management** | Federated Single Sign-On, Zero Trust IAM, Workload Identity (IRSA), WebAuthn MFA | Cisco Duo, Entra ID/Okta, AWS IAM / OIDC |
| **Network & VPC Segmentation** | 4-Tier VPC Subnet Model + TGW Hub-and-Spoke with Centralized Firewall Inspection | AWS TGW, Cisco Secure Firewall (FTD), GWLB |
| **Blast Radius & Lateral Defense** | Micro-segmentation with Reference Security Groups, Calico NetworkPolicies, and Istio mTLS | Calico, Istio Service Mesh, AWS SGs |
| **Container & App Security** | Non-root distroless containers, OPA Gatekeeper policies, KMS envelope encryption | OpenShift, AWS EKS, OPA Gatekeeper, AWS KMS |
| **Faculty Remote Access** | Zero Trust Network Access (ZTNA) with continuous device health posture checks | Cisco Secure Access, Cisco AnyConnect/Duo |
| **Simplicity & Scale** | GitOps and IaC automation with centralized XDR detection and automated remediation | Terraform, ArgoCD, Cisco XDR, GuardDuty |

---

## Conclusion

This hybrid data center network architecture delivers a robust, modern, and high-performance foundation for the college's digital infrastructure. By unifying **Zero Trust Network Access (ZTNA)**, **deterministic VPC micro-segmentation**, **eBPF/Kubernetes-native security policies**, and **automated IAM federation**, the design achieves maximum security assurance while remaining scalable, maintainable, and seamless for faculty, students, and IT administrators alike.
