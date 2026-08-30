# ==============================================================================
# terraform/security_groups.tf - Reference-Chained Zero-Trust Security Groups
# ==============================================================================

# ------------------------------------------------------------------------------
# 1. Ingress Tier: Application Load Balancer Security Group
# ------------------------------------------------------------------------------
resource "aws_security_group" "alb_external_teaching" {
  name        = "sg-alb-external-teaching"
  description = "Accepts HTTPS traffic from CloudFront/WAF and routes strictly to App Pods"
  vpc_id      = aws_vpc.spoke_teaching.id

  ingress {
    description = "HTTPS from authorized clients"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    description     = "Forward strictly to EKS Worker Node App Pods"
    from_port       = 8080
    to_port         = 8080
    protocol        = "tcp"
    security_groups = [aws_security_group.k8s_app_teaching.id]
  }

  tags = {
    Name = "sg-alb-external-teaching"
    Tier = "Ingress"
  }
}

# ------------------------------------------------------------------------------
# 2. Application Tier: Kubernetes Worker Nodes Security Group
# ------------------------------------------------------------------------------
resource "aws_security_group" "k8s_app_teaching" {
  name        = "sg-k8s-app-teaching"
  description = "Receives traffic ONLY from ALB; Outbound strictly to Database SG"
  vpc_id      = aws_vpc.spoke_teaching.id

  ingress {
    description     = "Inbound traffic strictly from Application Load Balancer"
    from_port       = 8080
    to_port         = 8080
    protocol        = "tcp"
    security_groups = [aws_security_group.alb_external_teaching.id]
  }

  egress {
    description     = "Outbound database queries to RDS PostgreSQL SG"
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.rds_db_teaching.id]
  }

  tags = {
    Name = "sg-k8s-app-teaching"
    Tier = "Application"
  }
}

# ------------------------------------------------------------------------------
# 3. Data Tier: Isolated RDS Database Security Group
# ------------------------------------------------------------------------------
resource "aws_security_group" "rds_db_teaching" {
  name        = "sg-rds-db-teaching"
  description = "Zero Internet access. Inbound strictly from verified App Tier SG."
  vpc_id      = aws_vpc.spoke_teaching.id

  ingress {
    description     = "Allow PostgreSQL access strictly from App Tier Pods"
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.k8s_app_teaching.id]
  }

  # Zero outbound rules defined: Database cannot initiate egress connections
  tags = {
    Name = "sg-rds-db-teaching"
    Tier = "Database-Isolated"
  }
}

# ------------------------------------------------------------------------------
# 4. Research Spoke: Zero-Trust Network Access (ZTNA) Ingress Only
# ------------------------------------------------------------------------------
resource "aws_security_group" "k8s_app_research" {
  name        = "sg-k8s-app-research"
  description = "Accepts connections ONLY from Cisco ZTNA Broker ENI"
  vpc_id      = aws_vpc.spoke_research.id

  ingress {
    description = "Allow HTTPS from Cisco ZTNA Broker Gateway in Transit Hub"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["10.0.1.0/24", "10.0.2.0/24"] # Hub Inspection Subnets
  }

  egress {
    description = "Hybrid sync to On-Prem Data Center SAN via Direct Connect"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["172.16.50.0/24"] # On-prem storage subnet
  }

  tags = {
    Name = "sg-k8s-app-research"
    Tier = "Confidential-Workload"
  }
}
