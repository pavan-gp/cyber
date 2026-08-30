/**
 * Cisco Cyber Security Hybrid Cloud Lab - Master Simulation & Telemetry Engine
 * Virtual Internship 2026
 */

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initAttackSimulator();
    initIamEvaluator();
    initIacViewer();
    initQuickAttacks();
    initPacketCanvasTracer();
    initXdrThreatHunter();
    initReportExporter();

    logPacket("INFO", "Cisco Zero-Trust Hybrid Datacenter telemetry engine initialized.");
    logPacket("SUCCESS", "AWS Direct Connect 10G link established with MACsec encryption.");
    logPacket("INFO", "Cisco Secure Firewall (FTD) cluster synchronized with AWS Gateway Load Balancer.");
});

/* ==========================================================================
   Navigation Tabs
   ========================================================================== */
function initNavigation() {
    const tabs = document.querySelectorAll('.nav-tab');
    const panes = document.querySelectorAll('.tab-pane');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            panes.forEach(p => p.classList.remove('active'));

            tab.classList.add('active');
            const targetPane = document.getElementById(tab.dataset.tab);
            if (targetPane) {
                targetPane.classList.add('active');
                if (tab.dataset.tab === 'packet-tracer') {
                    drawStaticCanvas();
                }
            }
        });
    });

    const clearBtn = document.getElementById('btn-clear-logs');
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            const logsContainer = document.getElementById('packet-logs');
            logsContainer.innerHTML = '<div class="log-entry info"><span class="timestamp">[SYSTEM]</span> Packet log cleared. Monitoring active.</div>';
        });
    }
}

/* ==========================================================================
   Live Packet Logging
   ========================================================================== */
function logPacket(level, message) {
    const logsContainer = document.getElementById('packet-logs');
    if (!logsContainer) return;

    const entry = document.createElement('div');
    const now = new Date();
    const timeStr = now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0');
    
    entry.className = `log-entry ${level.toLowerCase()}`;
    entry.innerHTML = `<span class="timestamp">[${timeStr}] [${level}]</span> ${escapeHtml(message)}`;
    
    logsContainer.appendChild(entry);
    logsContainer.scrollTop = logsContainer.scrollHeight;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.innerText = text;
    return div.innerHTML;
}

/* ==========================================================================
   Interactive HTML5 Canvas Packet Flow Tracer
   ========================================================================== */
let tracerAnimationId = null;

const flowPaths = {
    'faculty-to-research': {
        name: 'Faculty &rarr; ZTNA &rarr; TGW &rarr; Cisco FTD &rarr; Research Workload',
        nodes: [
            { x: 60, y: 130, label: 'Faculty Laptop', type: 'endpoint' },
            { x: 190, y: 130, label: 'Cisco Duo / ZTNA', type: 'ztna' },
            { x: 340, y: 130, label: 'AWS Transit Hub', type: 'tgw' },
            { x: 480, y: 70, label: 'Cisco FTD (DPI)', type: 'firewall' },
            { x: 620, y: 130, label: 'Research EKS (mTLS)', type: 'app' },
            { x: 700, y: 130, label: 'KMS Vault', type: 'storage' }
        ],
        steps: [
            "Step 1: Faculty workstation generates HTTPS request with Cisco Secure Client.",
            "Step 2: Cisco Duo evaluates device posture (FIDO2 MFA + OS patch) & issues scoped token.",
            "Step 3: Micro-tunnel routes into AWS Transit Gateway Attachment (isolated route table).",
            "Step 4: AWS GWLB encapsulates packet in GENEVE (port 6081) for Cisco Secure Firewall DPI.",
            "Step 5: Snort 3 IPS validates payload integrity; forwards to Research EKS pod.",
            "Step 6: Pod assumes temporary IRSA STS token to access encrypted KMS S3 vault."
        ]
    },
    'student-to-lms': {
        name: 'Student &rarr; WAF &rarr; ALB &rarr; Teaching Pod &rarr; Aurora DB',
        nodes: [
            { x: 60, y: 130, label: 'Student Browser', type: 'endpoint' },
            { x: 220, y: 130, label: 'AWS WAFv2', type: 'waf' },
            { x: 380, y: 130, label: 'Public Ingress ALB', type: 'alb' },
            { x: 530, y: 130, label: 'Teaching Pod (EKS)', type: 'app' },
            { x: 680, y: 130, label: 'Aurora DB (Isolated)', type: 'db' }
        ],
        steps: [
            "Step 1: Student opens browser to access course management portal.",
            "Step 2: AWS WAFv2 inspects request for SQLi, XSS, and rate limits (max 1000 req/5min).",
            "Step 3: Ingress ALB terminates TLS 1.3 and validates host header.",
            "Step 4: Chained Security Group forwards strictly to App Pods on port 8080.",
            "Step 5: App queries Aurora PostgreSQL inside the isolated DB subnet (zero internet route)."
        ]
    },
    'hybrid-cloud-sync': {
        name: 'Research Pod (Cloud) &rarr; TGW &rarr; Direct Connect &rarr; On-Prem SAN',
        nodes: [
            { x: 60, y: 130, label: 'Research Pod (EKS)', type: 'app' },
            { x: 230, y: 130, label: 'Transit Gateway', type: 'tgw' },
            { x: 400, y: 130, label: 'Direct Connect (10G)', type: 'dx' },
            { x: 560, y: 130, label: 'Cisco ASR / FTD', type: 'firewall' },
            { x: 700, y: 130, label: 'On-Prem Core SAN', type: 'storage' }
        ],
        steps: [
            "Step 1: EKS Research pod initiates dataset replication stream.",
            "Step 2: TGW routes traffic via Direct Connect Gateway (DXGW).",
            "Step 3: Packet traverses 10G AWS Direct Connect with IEEE 802.1AE MACsec wire encryption.",
            "Step 4: Cisco ASR 1000 router terminates BGP session and hands off to Cisco FTD firewall.",
            "Step 5: Verified packet is written to enterprise on-premises SAN storage."
        ]
    }
};

function initPacketCanvasTracer() {
    const canvas = document.getElementById('packet-flow-canvas');
    if (!canvas) return;

    drawStaticCanvas();

    document.getElementById('btn-inject-packet')?.addEventListener('click', () => {
        const selected = document.getElementById('tracer-path-select').value;
        animatePacketFlow(selected);
    });

    document.getElementById('btn-reset-tracer')?.addEventListener('click', () => {
        if (tracerAnimationId) cancelAnimationFrame(tracerAnimationId);
        drawStaticCanvas();
        document.getElementById('packet-step-info').innerHTML = '<strong>Packet Status:</strong> Flow reset. Ready for injection.';
    });
}

function drawStaticCanvas() {
    const canvas = document.getElementById('packet-flow-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const selected = document.getElementById('tracer-path-select')?.value || 'faculty-to-research';
    const path = flowPaths[selected];

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw connection lines
    ctx.strokeStyle = '#30363d';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    path.nodes.forEach((node, i) => {
        if (i === 0) ctx.moveTo(node.x, node.y);
        else ctx.lineTo(node.x, node.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw nodes
    path.nodes.forEach(node => {
        ctx.fillStyle = '#161b22';
        ctx.strokeStyle = '#00bceb';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(node.x, node.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f3f4f6';
        ctx.font = '10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(node.label, node.x, node.y + 32);
    });
}

function animatePacketFlow(pathKey) {
    if (tracerAnimationId) cancelAnimationFrame(tracerAnimationId);
    const canvas = document.getElementById('packet-flow-canvas');
    const ctx = canvas.getContext('2d');
    const path = flowPaths[pathKey];
    const stepBox = document.getElementById('packet-step-info');

    let currentSegment = 0;
    let progress = 0;

    logPacket("INFO", `[PACKET TRACER] Injected test packet into path: ${path.name}`);

    function animate() {
        drawStaticCanvas();

        const startNode = path.nodes[currentSegment];
        const endNode = path.nodes[currentSegment + 1];

        const curX = startNode.x + (endNode.x - startNode.x) * progress;
        const curY = startNode.y + (endNode.y - startNode.y) * progress;

        // Draw animated packet particle
        ctx.fillStyle = '#06b6d4';
        ctx.shadowColor = '#00bceb';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(curX, curY, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        stepBox.innerHTML = `<strong>Active Hop:</strong> ${path.steps[currentSegment] || 'Packet transmission complete.'}`;

        progress += 0.03;

        if (progress >= 1) {
            progress = 0;
            currentSegment++;
            if (currentSegment < path.nodes.length - 1) {
                logPacket("SUCCESS", `[HOP ${currentSegment}] ${path.steps[currentSegment]}`);
            }
        }

        if (currentSegment < path.nodes.length - 1) {
            tracerAnimationId = requestAnimationFrame(animate);
        } else {
            stepBox.innerHTML = `<strong>Packet Status:</strong> <span style="color:#10b981;">Transmission Complete (200 OK) - Zero Trust & DPI Validated.</span>`;
            logPacket("SUCCESS", `[PACKET TRACER] End-to-end delivery verified with zero policy violations.`);
        }
    }

    animate();
}

/* ==========================================================================
   Cisco XDR Threat Hunter & Incident Response
   ========================================================================== */
function initXdrThreatHunter() {
    document.getElementById('btn-run-xdr-search')?.addEventListener('click', () => {
        const query = document.getElementById('xdr-query-input').value;
        logPacket("INFO", `[CISCO XDR] Executing search query: ${query}`);
    });

    document.querySelectorAll('.badge-filter').forEach(btn => {
        btn.addEventListener('click', () => {
            const queryInput = document.getElementById('xdr-query-input');
            queryInput.value = btn.dataset.query;
            logPacket("INFO", `[CISCO XDR] Filter applied: ${btn.dataset.query}`);
        });
    });

    const statusBox = document.getElementById('remediation-status-box');

    document.getElementById('btn-act-isolate-pod')?.addEventListener('click', () => {
        statusBox.className = 'remediation-box active';
        statusBox.innerHTML = `<strong>SUCCESS:</strong> Pod [teaching-frontend-79b8d-xk2l] quarantined. EKS worker node cordoned. New sanitized replica scheduled.`;
        logPacket("DANGER", "CISCO XDR RESPONSE: Cordoned node ip-10-100-10-42.ec2.internal and evicted malicious pod.");
    });

    document.getElementById('btn-act-revoke-iam')?.addEventListener('click', () => {
        statusBox.className = 'remediation-box active';
        statusBox.innerHTML = `<strong>SUCCESS:</strong> AWS STS temporary session token revoked for role [EKSResearchWorkloadRole]. Principal invalidated.`;
        logPacket("WARNING", "CISCO XDR RESPONSE: AWS STS PutUserPolicy/RevokeToken executed across IAM federation.");
    });

    document.getElementById('btn-act-isolate-endpoint')?.addEventListener('click', () => {
        statusBox.className = 'remediation-box active';
        statusBox.innerHTML = `<strong>SUCCESS:</strong> Cisco Secure Client commanded to isolate endpoint (Prof. Alice laptop). Network traffic suspended.`;
        logPacket("DANGER", "CISCO XDR RESPONSE: Endpoint 192.168.1.104 placed in strict network isolation.");
    });

    document.getElementById('btn-act-waf-block')?.addEventListener('click', () => {
        statusBox.className = 'remediation-box active';
        statusBox.innerHTML = `<strong>SUCCESS:</strong> Offending IP added to AWS WAFv2 IPSet [cisco-campus-blocklist]. Block rule active.`;
        logPacket("SUCCESS", "CISCO XDR RESPONSE: AWS WAFv2 Block Rule injected for malicious IP CIDR.");
    });
}

/* ==========================================================================
   Executive Report Export
   ========================================================================== */
function initReportExporter() {
    document.getElementById('btn-export-report')?.addEventListener('click', () => {
        window.print();
    });
}

/* ==========================================================================
   Attack Simulator Engine
   ========================================================================== */
const attackScenarios = {
    'lateral-db': {
        name: 'Lateral Movement: Teaching Frontend Pod to Aurora Database',
        targetNodes: ['node-teaching-app', 'node-teaching-db'],
        compromiseNode: 'node-teaching-app',
        steps: [
            {
                layer: 'Layer 1: Kubernetes Pod Boundary',
                title: 'CVE Exploit Execution in Teaching Frontend Pod',
                badge: 'ALERT',
                badgeClass: 'drop',
                desc: 'Attacker executes Remote Code Execution (RCE) in a public web container and attempts port scan on 10.100.20.0/24.',
                log: 'INTRUSION DETECTED: Pod [teaching-frontend-79b8d-xk2l] spawned unauthorized shell process /bin/sh'
            },
            {
                layer: 'Layer 2: Calico NetworkPolicy & Micro-Segmentation',
                title: 'Namespace Isolation & Label Check',
                badge: 'INTERCEPTED',
                badgeClass: 'intercepted',
                desc: 'Calico NetworkPolicy [deny-all-egress-except-allowed] matches pod labels. Direct database access from frontend is explicitly denied.',
                log: 'CALICO POLICY BLOCK: Drop TCP packet from src=10.100.12.45:49152 to dst=10.100.20.10:5432 (Rule: default-deny-egress)'
            },
            {
                layer: 'Layer 3: AWS Security Group Reference Chaining',
                title: 'Security Group State Validation',
                badge: 'DROPPED',
                badgeClass: 'drop',
                desc: 'Aurora RDS Security Group [sg-rds-db-teaching] only permits inbound TCP 5432 from [sg-k8s-backend-api], not [sg-k8s-frontend].',
                log: 'VPC FLOW LOG: REJECT OK src=10.100.12.45 dst=10.100.20.10 proto=TCP dport=5432 action=DROP'
            },
            {
                layer: 'Layer 4: Cisco XDR Incident Response',
                title: 'Automated Quarantine & Pod Eviction',
                badge: 'CONTAINED',
                badgeClass: 'pass',
                desc: 'Cisco XDR correlates VPC flow rejections and instructs Kubernetes control plane to cordoned node and evict compromised pod.',
                log: 'CISCO XDR ACTION: Automated quarantine trigger sent. Pod [teaching-frontend-79b8d-xk2l] terminated. New sanitized replica spawned.'
            }
        ]
    },
    'spoke-to-spoke': {
        name: 'Cross-VPC Pivot: Spoke 1 (Teaching) to Spoke 2 (Research)',
        targetNodes: ['node-teaching-app', 'node-tgw', 'node-cisco-ftd', 'node-research-app'],
        compromiseNode: 'node-teaching-app',
        steps: [
            {
                layer: 'Layer 1: Spoke VPC Route Table',
                title: 'Egress Route Evaluation',
                badge: 'INTERCEPTED',
                badgeClass: 'intercepted',
                desc: 'Traffic to 10.200.0.0/16 is directed to AWS Transit Gateway Attachment (no direct VPC peering exists).',
                log: 'TGW ROUTE: Packet routed to TGW-Attachment-Hub [tgw-attach-0a91fbc8]'
            },
            {
                layer: 'Layer 2: AWS Transit Gateway Hub Routing',
                title: 'Inspection Hub Redirection',
                badge: 'INSPECTED',
                badgeClass: 'intercepted',
                desc: 'TGW Spoke Route Table forces all inter-VPC traffic to traverse the Inspection Hub VPC via Gateway Load Balancer (GWLB).',
                log: 'GWLB ENI: Traffic encapsulated via GENEVE and forwarded to Cisco Secure Firewall pool'
            },
            {
                layer: 'Layer 3: Cisco Secure Firewall (FTD Snort 3 IPS)',
                title: 'Deep Packet Inspection & Lateral Anomaly Rule',
                badge: 'BLOCKED',
                badgeClass: 'drop',
                desc: 'Cisco FTD detects lateral port scan (SYN scan against Research VPC subnet) and matches Snort SID 100492.',
                log: 'CISCO FTD ALERT: Snort3 SID 100492 [MALWARE-CNC Lateral Recon Probe Detected] Action: DROP CONNECTION'
            }
        ]
    },
    'faculty-unpatched': {
        name: 'Faculty Remote Access with Non-Compliant Device',
        targetNodes: ['node-faculty-workstation', 'node-duo-broker', 'node-ztna-gateway'],
        compromiseNode: 'node-faculty-workstation',
        steps: [
            {
                layer: 'Layer 1: Cisco Secure Client Posture Check',
                title: 'Endpoint Health Assessment',
                badge: 'NON-COMPLIANT',
                badgeClass: 'drop',
                desc: 'Cisco Duo Device Insight agent detects unpatched OS (macOS 12.1 vs required 14.x) and disabled disk encryption (FileVault OFF).',
                log: 'DUO DEVICE INSIGHT: Health check failed for user prof.alice@college.edu. OS: Outdated. EDR: Disabled.'
            },
            {
                layer: 'Layer 2: Contextual SAML Policy Denial',
                title: 'Conditional Access Token Block',
                badge: 'DENIED',
                badgeClass: 'drop',
                desc: 'Central IdP refuses to issue SAML assertion for internal research repos until endpoint satisfies compliance baseline.',
                log: 'IDP AUDIT: Access Token Request REJECTED. Reason: HealthPolicyViolation (Device_Health_Score < 85)'
            },
            {
                layer: 'Layer 3: ZTNA Zero-Trust Broker',
                title: 'Micro-tunnel Never Established',
                badge: 'PROTECTED',
                badgeClass: 'pass',
                desc: 'Because no valid token is presented, Cisco Secure Access never opens a network path. Internal servers remain 100% invisible.',
                log: 'ZTNA BROKER: Zero IP allocated. Internal resources [research.internal.college.edu] remain completely unresolvable.'
            }
        ]
    },
    'stolen-creds': {
        name: 'Static AWS Credentials Theft Attempt',
        targetNodes: ['node-research-app', 'node-research-vault'],
        compromiseNode: 'node-research-app',
        steps: [
            {
                layer: 'Layer 1: Workload Identity Architecture (IRSA)',
                title: 'Zero Hardcoded Keys Policy',
                badge: 'PROTECTED',
                badgeClass: 'pass',
                desc: 'Pods do not have static AWS_ACCESS_KEY_ID environment variables. All access relies on ephemeral OIDC ServiceAccount tokens.',
                log: 'IRSA VERIFY: Pod mounted with projected token at /var/run/secrets/eks.amazonaws.com/serviceaccount/token'
            },
            {
                layer: 'Layer 2: AWS STS Token Exchange',
                title: 'STS AssumeRoleWithWebIdentity',
                badge: 'SCOPED',
                badgeClass: 'intercepted',
                desc: 'STS issues temporary 60-minute scoped session token restricted strictly to specific KMS encrypted Research S3 prefix.',
                log: 'AWS STS: AssumedRole [arn:aws:iam::123456789012:role/ResearchDataVaultRole] Duration: 3600s'
            },
            {
                layer: 'Layer 3: S3 Bucket Policy & VPC Endpoint Restriction',
                title: 'Egress Path Enforcement',
                badge: 'ENFORCED',
                badgeClass: 'pass',
                desc: 'S3 Bucket Policy explicitly denies any request originating outside PrivateLink VPC Endpoint `vpce-0987654321`.',
                log: 'S3 POLICY: Condition [aws:sourceVpce == vpce-0987654321] PASSED. Data access strictly quarantined to internal VPC.'
            }
        ]
    },
    'root-breakout': {
        name: 'Container Privilege Escalation & HostPath Mount',
        targetNodes: ['node-openshift', 'node-teaching-app'],
        compromiseNode: 'node-openshift',
        steps: [
            {
                layer: 'Layer 1: OPA Gatekeeper Admission Controller',
                title: 'Kubernetes API Admission Webhook',
                badge: 'REJECTED',
                badgeClass: 'drop',
                desc: 'OPA Gatekeeper constraint [k8sazurev1blockprivilege] detects `securityContext.privileged: true` in deployment manifest.',
                log: 'ADMISSION WEBHOOK: Deployment rejected by gatekeeper. Reason: Privileged containers are strictly forbidden.'
            },
            {
                layer: 'Layer 2: Read-Only Root Filesystem',
                title: 'Runtime Kernel Immutability',
                badge: 'BLOCKED',
                badgeClass: 'intercepted',
                desc: 'Container runs with `readOnlyRootFilesystem: true` and non-root UID 10001. No binaries can be written to disk.',
                log: 'KERNEL SECURITY: Read-only file system error on write attempt to /etc/shadow or /tmp/exploit'
            }
        ]
    }
};

function initQuickAttacks() {
    document.getElementById('btn-attack-lateral')?.addEventListener('click', () => { triggerScenario('lateral-db'); });
    document.getElementById('btn-attack-posture')?.addEventListener('click', () => { triggerScenario('faculty-unpatched'); });
    document.getElementById('btn-attack-exfil')?.addEventListener('click', () => { triggerScenario('stolen-creds'); });
    document.getElementById('btn-attack-podroot')?.addEventListener('click', () => { triggerScenario('root-breakout'); });
}

function triggerScenario(scenarioId) {
    document.querySelector('.nav-tab[data-tab="attack-sim"]')?.click();
    const radio = document.querySelector(`input[name="attack-scenario"][value="${scenarioId}"]`);
    if (radio) radio.checked = true;
    runSimulation(scenarioId);
}

function initAttackSimulator() {
    document.getElementById('btn-run-simulation')?.addEventListener('click', () => {
        const selected = document.querySelector('input[name="attack-scenario"]:checked');
        if (selected) runSimulation(selected.value);
    });
}

function runSimulation(scenarioKey) {
    const scenario = attackScenarios[scenarioKey];
    if (!scenario) return;

    const traceContainer = document.getElementById('sim-trace-flow');
    traceContainer.innerHTML = '';

    document.querySelectorAll('.node-card').forEach(n => {
        n.classList.remove('compromised', 'blocked', 'protected');
    });

    logPacket("WARNING", `--- SIMULATION INITIATED: ${scenario.name} ---`);

    const compNode = document.getElementById(scenario.compromiseNode);
    if (compNode) compNode.classList.add('compromised');

    scenario.steps.forEach((step, index) => {
        setTimeout(() => {
            const layerDiv = document.createElement('div');
            layerDiv.className = `defense-layer ${step.badgeClass === 'drop' ? 'alert' : 'blocked'}`;
            layerDiv.innerHTML = `
                <div class="layer-title">
                    <span>${step.layer}: ${step.title}</span>
                    <span class="layer-badge ${step.badgeClass}">${step.badge}</span>
                </div>
                <div class="layer-desc">${step.desc}</div>
            `;
            traceContainer.appendChild(layerDiv);

            logPacket(step.badgeClass === 'drop' ? "DANGER" : "SUCCESS", step.log);

            if (index === scenario.steps.length - 1) {
                scenario.targetNodes.forEach(nodeId => {
                    if (nodeId !== scenario.compromiseNode) {
                        const targetElem = document.getElementById(nodeId);
                        if (targetElem) targetElem.classList.add('protected');
                    }
                });
                logPacket("SUCCESS", `--- ATTACK CONTAINED: Blast radius restricted to zero lateral expansion. ---`);
            }
        }, (index + 1) * 600);
    });
}

/* ==========================================================================
   IAM & ZTNA Policy Evaluator
   ========================================================================== */
function initIamEvaluator() {
    const form = document.getElementById('iam-eval-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const subject = document.getElementById('iam-subject').value;
        const deviceHealth = document.getElementById('iam-device-health').value;
        const mfaType = document.getElementById('iam-mfa-type').value;
        const resource = document.getElementById('iam-resource').value;

        evaluatePolicy(subject, deviceHealth, mfaType, resource);
    });
}

function evaluatePolicy(subject, deviceHealth, mfaType, resource) {
    const verdictContainer = document.getElementById('iam-verdict-display');
    const tokenDisplay = document.getElementById('token-json');

    let allowed = false;
    let reasons = [];
    let policyRole = "None";

    if (subject === 'faculty-alice') {
        if (deviceHealth !== 'compliant') {
            reasons.push("FAILED: Endpoint is non-compliant with Cisco Duo Posture policy.");
        } else if (mfaType !== 'fido2' && mfaType !== 'duo-push') {
            reasons.push("FAILED: Phishing-resistant MFA (FIDO2 or Duo Push) is strictly required for Faculty.");
        } else if (resource === 'research-repo' || resource === 'lms-portal') {
            allowed = true;
            policyRole = "arn:aws:iam::123456789012:role/FacultyAcademicRole";
            reasons.push("SUCCESS: Validated Faculty Identity + Compliant Workstation + FIDO2 MFA.");
        } else {
            reasons.push("DENIED: Faculty role does not have authorization to access Core Database or K8s API.");
        }
    } else if (subject === 'student-bob') {
        if (resource === 'lms-portal') {
            allowed = true;
            policyRole = "arn:aws:iam::123456789012:role/StudentLMSAccessRole";
            reasons.push("SUCCESS: Granted read access to Learning Management System.");
        } else {
            reasons.push("DENIED: Students are prohibited from accessing Research Repos, On-Prem DBs, or K8s APIs.");
        }
    } else if (subject === 'pod-research') {
        if (mfaType === 'irsa-jwt' && resource === 'research-repo') {
            allowed = true;
            policyRole = "arn:aws:iam::123456789012:role/EKSResearchWorkloadRole";
            reasons.push("SUCCESS: OIDC JWT verified. Scoped temporary AWS STS token issued for Research S3 Bucket.");
        } else {
            reasons.push("DENIED: Machine identity must authenticate via valid IRSA projected token.");
        }
    } else if (subject === 'pod-teaching') {
        if (mfaType === 'irsa-jwt' && resource === 'lms-portal') {
            allowed = true;
            policyRole = "arn:aws:iam::123456789012:role/EKSTeachingWorkloadRole";
            reasons.push("SUCCESS: IRSA Token authenticated for Teaching App workload.");
        } else {
            reasons.push("DENIED: Teaching Pod has zero access to Research Repositories or On-Prem DB.");
        }
    } else {
        reasons.push("DENIED: External contractor identity requires temporary JIT approval workflow.");
    }

    if (allowed) {
        verdictContainer.innerHTML = `
            <div class="verdict-banner allow">
                <span class="verdict-status text-green">ACCESS GRANTED (200 OK)</span>
                <p>${reasons.join(' ')}</p>
            </div>
        `;
        logPacket("SUCCESS", `IAM AUTH SUCCESS: Subject [${subject}] granted access to [${resource}] under Role [${policyRole}]`);
    } else {
        verdictContainer.innerHTML = `
            <div class="verdict-banner deny">
                <span class="verdict-status text-red">ACCESS DENIED (403 FORBIDDEN)</span>
                <p>${reasons.join(' ')}</p>
            </div>
        `;
        logPacket("DANGER", `IAM AUTH DENIED: Subject [${subject}] failed evaluation for [${resource}]. Reasons: ${reasons.join(' ')}`);
    }

    const tokenObj = {
        "iss": "https://auth.university.edu/oauth2/v1",
        "sub": subject,
        "aud": "cisco-ztna-gateway",
        "auth_time": Math.floor(Date.now() / 1000),
        "exp": Math.floor(Date.now() / 1000) + (allowed ? 3600 : 0),
        "verdict": allowed ? "ALLOW" : "DENY",
        "assumed_role_arn": policyRole,
        "device_posture": {
            "health_status": deviceHealth,
            "mfa_method": mfaType,
            "cisco_duo_trusted_endpoint": deviceHealth === 'compliant'
        },
        "target_resource": resource
    };

    tokenDisplay.innerText = JSON.stringify(tokenObj, null, 2);
}

/* ==========================================================================
   IaC & Manifest Viewer
   ========================================================================== */
const iacCodeTemplates = {
    'tf-security-groups': `# terraform/security_groups.tf - Reference-Chained Security Group Architecture
resource "aws_security_group" "alb_external_teaching" {
  name        = "sg-alb-external-teaching"
  description = "Accepts HTTPS traffic from CloudFront/WAF and routes strictly to App Pods"
  vpc_id      = aws_vpc.spoke_teaching.id

  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port       = 8080
    to_port         = 8080
    protocol        = "tcp"
    security_groups = [aws_security_group.k8s_app_teaching.id]
  }
}

resource "aws_security_group" "rds_db_teaching" {
  name        = "sg-rds-db-teaching"
  description = "Zero Internet access. Inbound strictly from verified App Tier SG."
  vpc_id      = aws_vpc.spoke_teaching.id

  ingress {
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.k8s_app_teaching.id]
  }
  # Zero outbound rules: Database cannot initiate egress connections
}`,

    'tf-transit-hub': `# terraform/vpc_transit_hub.tf - AWS Transit Gateway & Multi-Tier Spokes
resource "aws_ec2_transit_gateway" "central_hub" {
  description                     = "Central Transit Gateway for Cisco Hybrid Data Center Interconnect"
  default_route_table_association = "disable"
  default_route_table_propagation = "disable"
  auto_accept_shared_attachments  = "enable"
}

resource "aws_dx_gateway" "dx_gw" {
  name            = "dxgw-college-cisco-datacenter"
  amazon_side_asn = "64512"
}

resource "aws_dx_gateway_association" "dx_tgw_assoc" {
  dx_gateway_id         = aws_dx_gateway.dx_gw.id
  associated_gateway_id = aws_ec2_transit_gateway.central_hub.id
  allowed_prefixes      = ["10.0.0.0/16", "10.100.0.0/16", "10.200.0.0/16"]
}`,

    'tf-cisco-gwlb': `# terraform/cisco_ftd_gwlb.tf - AWS Gateway Load Balancer & Cisco FTD Pool
resource "aws_lb" "gwlb_hub" {
  name               = "gwlb-cisco-ftd-hub"
  load_balancer_type = "gateway"
  subnets            = [aws_subnet.hub_fw_az1.id, aws_subnet.hub_fw_az2.id]
}

resource "aws_lb_target_group" "ftd_target_group" {
  name        = "tg-cisco-ftd-geneve"
  port        = 6081
  protocol    = "GENEVE"
  vpc_id      = aws_vpc.hub_inspection.id
  target_type = "instance"
}`,

    'tf-waf': `# terraform/waf_shield.tf - AWS WAFv2 OWASP Top 10 & Rate Limiting
resource "aws_wafv2_web_acl" "ingress_web_acl" {
  name        = "cisco-campus-ingress-waf"
  scope       = "REGIONAL"

  default_action { allow {} }

  rule {
    name     = "RateLimitPerIP"
    priority = 1
    action { block {} }
    statement {
      rate_based_statement {
        limit              = 1000
        aggregate_key_type = "IP"
      }
    }
    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "WAFRateLimitRule"
      sampled_requests_enabled   = true
    }
  }
}`,

    'k8s-istio': `# k8s/istio-service-mesh.yaml - Strict mTLS & Layer 7 Authorization
apiVersion: security.istio.io/v1beta1
kind: PeerAuthentication
metadata:
  name: default-strict-mtls
  namespace: teaching-apps
spec:
  mtls:
    mode: STRICT
---
apiVersion: security.istio.io/v1beta1
kind: AuthorizationPolicy
metadata:
  name: allow-frontend-to-backend-api
  namespace: teaching-apps
spec:
  selector:
    matchLabels:
      app.kubernetes.io/tier: backend-api
  action: ALLOW
  rules:
  - from:
    - source:
        principals: ["cluster.local/ns/teaching-apps/sa/teaching-frontend-sa"]
    to:
    - operation:
        methods: ["GET", "POST"]
        paths: ["/api/v1/courses*", "/api/v1/grades*"]`,

    'k8s-cilium': `# k8s/cilium-ebpf-policies.yaml - Kernel-Level L7 eBPF Filtering
apiVersion: "cilium.io/v2"
kind: CiliumNetworkPolicy
metadata:
  name: "cilium-l7-research-protection"
  namespace: "research-repos"
spec:
  endpointSelector:
    matchLabels:
      app.kubernetes.io/tier: research-api
  ingress:
  - fromEndpoints:
    - matchLabels:
        io.kubernetes.pod.namespace: research-repos
        app.kubernetes.io/tier: ztna-proxy
    toPorts:
    - ports:
      - port: "443"
        protocol: TCP
      rules:
        http:
        - method: "GET"
          path: "/v1/datasets/.*"`,

    'k8s-calico': `# k8s/calico-network-policies.yaml - Default Deny & Micro-Segmentation
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-all-teaching
  namespace: teaching-apps
spec:
  podSelector: {}
  policyTypes:
  - Ingress
  - Egress`
};

function initIacViewer() {
    const tabs = document.querySelectorAll('.iac-tab-btn');
    const codeDisplay = document.getElementById('code-display');
    const filenameDisplay = document.getElementById('active-filename');
    const copyBtn = document.getElementById('btn-copy-code');

    function updateCode(key) {
        if (iacCodeTemplates[key] && codeDisplay) {
            codeDisplay.innerText = iacCodeTemplates[key];
        }
    }

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            const fileKey = tab.dataset.file;
            if (filenameDisplay) {
                filenameDisplay.innerText = tab.innerText;
            }
            updateCode(fileKey);
        });
    });

    if (copyBtn) {
        copyBtn.addEventListener('click', () => {
            if (codeDisplay) {
                navigator.clipboard.writeText(codeDisplay.innerText).then(() => {
                    const originalText = copyBtn.innerText;
                    copyBtn.innerText = 'Copied!';
                    setTimeout(() => copyBtn.innerText = originalText, 2000);
                });
            }
        });
    }

    updateCode('tf-security-groups');
}
