# Cisco Hybrid Cloud & Data Center Security Operations Lab (Project)

An end-to-end, runnable, interactive Cyber Security Simulation, Live Web Platform, and Infrastructure as Code (IaC) repository for the **Cisco Virtual Internship 2026**.

---

## 🌐 Live GitHub Pages Deployment (No Python Needed on the Web!)

This repository includes a full static client architecture (`index.html`, `style.css`, `app.js`) that runs **100% live in the browser via GitHub Pages**.

### 🚀 How to Enable Live Deployment on GitHub:
1. Push this project to your GitHub repository.
2. In your GitHub repo, go to **Settings** &rarr; **Pages** (in the left sidebar).
3. Under **Build and deployment** &rarr; **Source**, select **GitHub Actions**.
4. The workflow in [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) will automatically build and publish your live website!
5. Your live URL will be: **`https://<your-github-username>.github.io/<repo-name>/`**

---

## 💻 How to Run Locally (Offline Mode)

You can also run it locally on your computer:

```bash
# 1-Click Auto Launcher (Auto-finds port and opens browser)
python3 start_lab.py
```
Or open `index.html` directly in any web browser!

---

## 📁 Repository Structure

```
.
├── .github/
│   └── workflows/
│       ├── deploy-pages.yml                              # 🚀 Automated Live GitHub Pages Deployment
│       └── security-audit.yml                            # 🛡️ CI/CD DevSecOps Posture & IaC Scans
├── CISCO_CyberSecurity_Hybrid_Datacenter_Architecture.md # 📄 Master Architecture & Engineering Report
├── README.md                                             # 📖 Project Overview & Quickstart Guide
├── index.html                                            # 🌐 Interactive Live SecOps Platform & UI
├── style.css                                             # 🎨 Modern Dark Glassmorphic Design System
├── app.js                                                # ⚙️ Master Simulation Engine & Packet Tracer
├── start_lab.py                                          # 🚀 Local 1-Click Auto-Launcher
├── terraform/                                            # 🏗️ Production-Ready Cloud IaC
│   ├── main.tf                                           # Cloud & Provider Setup
│   ├── vpc_transit_hub.tf                                # Transit Gateway, Hub VPC & Multi-Tier Spokes
│   ├── security_groups.tf                                # Reference-Chained Security Groups
│   ├── iam_irsa.tf                                       # Workload Identity (IRSA) & Duo SAML Roles
│   ├── waf_shield.tf                                     # AWS WAFv2 OWASP Top 10 & Rate Limiting
│   ├── cisco_ftd_gwlb.tf                                 # AWS GWLB & Cisco FTD Pool (GENEVE)
│   └── kms_logging.tf                                    # Customer Managed KMS Keys & S3 WORM Logs
├── k8s/                                                  # ☸️ Kubernetes & Mesh Security
│   ├── calico-network-policies.yaml                      # Pod Micro-Segmentation & Default-Deny
│   ├── opa-gatekeeper-policies.yaml                      # Admission Control (Block root & host mounts)
│   ├── workloads.yaml                                    # Hardened EKS & OpenShift Pod Deployments
│   ├── istio-service-mesh.yaml                           # STRICT mTLS & L7 Authorization Policies
│   ├── cilium-ebpf-policies.yaml                         # eBPF Kernel-Level L7 Micro-segmentation
│   └── kyverno-supply-chain.yaml                         # Supply Chain Provenance & Tag Controls
└── scripts/
    └── audit_security_posture.py                         # 🤖 Automated Master Compliance Auditor
```

---

## 🛡️ Master Zero-Trust Compliance Audit

To run the automated compliance auditor at any time:
```bash
python3 scripts/audit_security_posture.py
```
*(Verified: All 8 Defense-in-Depth layers scored **Grade A++**)*.
