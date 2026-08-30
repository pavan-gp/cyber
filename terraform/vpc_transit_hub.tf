# ==============================================================================
# terraform/vpc_transit_hub.tf - Transit Gateway, Hub VPC & Multi-Tier Spoke VPCs
# ==============================================================================

# Central AWS Transit Gateway
resource "aws_ec2_transit_gateway" "central_hub" {
  description                     = "Central Transit Gateway for Cisco Hybrid Data Center Interconnect"
  default_route_table_association = "disable"
  default_route_table_propagation = "disable"
  auto_accept_shared_attachments  = "enable"
  dns_support                     = "enable"
  vpn_ecmp_support                = "enable"

  tags = {
    Name = "tgw-central-cisco-hub"
  }
}

# ------------------------------------------------------------------------------
# 1. Inspection & Transit Hub VPC (Hosts Cisco Secure Firewall FTD Pool)
# ------------------------------------------------------------------------------
resource "aws_vpc" "hub_inspection" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = {
    Name = "vpc-hub-inspection"
    Tier = "Inspection"
  }
}

resource "aws_subnet" "hub_fw_az1" {
  vpc_id            = aws_vpc.hub_inspection.id
  cidr_block        = "10.0.1.0/24"
  availability_zone = "${var.aws_region}a"
  tags              = { Name = "subnet-hub-cisco-ftd-az1" }
}

resource "aws_subnet" "hub_fw_az2" {
  vpc_id            = aws_vpc.hub_inspection.id
  cidr_block        = "10.0.2.0/24"
  availability_zone = "${var.aws_region}b"
  tags              = { Name = "subnet-hub-cisco-ftd-az2" }
}

# ------------------------------------------------------------------------------
# 2. Spoke VPC: Teaching Tools (EKS / Public Web / Isolated RDS)
# ------------------------------------------------------------------------------
resource "aws_vpc" "spoke_teaching" {
  cidr_block           = "10.100.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = {
    Name = "vpc-spoke-teaching-tools"
    Tier = "Academic-Apps"
  }
}

# Ingress ALB Subnet
resource "aws_subnet" "teaching_ingress_az1" {
  vpc_id            = aws_vpc.spoke_teaching.id
  cidr_block        = "10.100.1.0/24"
  availability_zone = "${var.aws_region}a"
  tags              = { Name = "subnet-teaching-ingress-az1" }
}

# EKS Application Subnet
resource "aws_subnet" "teaching_app_az1" {
  vpc_id            = aws_vpc.spoke_teaching.id
  cidr_block        = "10.100.10.0/22"
  availability_zone = "${var.aws_region}a"
  tags              = { Name = "subnet-teaching-app-az1" }
}

# Isolated RDS Database Subnet (No Internet Route)
resource "aws_subnet" "teaching_db_az1" {
  vpc_id            = aws_vpc.spoke_teaching.id
  cidr_block        = "10.100.20.0/24"
  availability_zone = "${var.aws_region}a"
  tags              = { Name = "subnet-teaching-db-isolated-az1" }
}

# ------------------------------------------------------------------------------
# 3. Spoke VPC: Research Repositories (Confidential Workloads)
# ------------------------------------------------------------------------------
resource "aws_vpc" "spoke_research" {
  cidr_block           = "10.200.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = {
    Name = "vpc-spoke-research-repos"
    Tier = "Confidential-Research"
  }
}

resource "aws_subnet" "research_app_az1" {
  vpc_id            = aws_vpc.spoke_research.id
  cidr_block        = "10.200.10.0/22"
  availability_zone = "${var.aws_region}a"
  tags              = { Name = "subnet-research-app-az1" }
}

resource "aws_subnet" "research_data_isolated_az1" {
  vpc_id            = aws_vpc.spoke_research.id
  cidr_block        = "10.200.20.0/24"
  availability_zone = "${var.aws_region}a"
  tags              = { Name = "subnet-research-data-isolated-az1" }
}

# ------------------------------------------------------------------------------
# 4. AWS Transit Gateway Attachments & Isolated Route Tables
# ------------------------------------------------------------------------------
resource "aws_ec2_transit_gateway_vpc_attachment" "tgw_attach_teaching" {
  transit_gateway_id = aws_ec2_transit_gateway.central_hub.id
  vpc_id             = aws_vpc.spoke_teaching.id
  subnet_ids         = [aws_subnet.teaching_app_az1.id]

  tags = { Name = "tgw-attachment-spoke-teaching" }
}

resource "aws_ec2_transit_gateway_vpc_attachment" "tgw_attach_research" {
  transit_gateway_id = aws_ec2_transit_gateway.central_hub.id
  vpc_id             = aws_vpc.spoke_research.id
  subnet_ids         = [aws_subnet.research_app_az1.id]

  tags = { Name = "tgw-attachment-spoke-research" }
}

# ------------------------------------------------------------------------------
# 5. Hybrid Direct Connect Gateway Interconnect
# ------------------------------------------------------------------------------
resource "aws_dx_gateway" "dx_gw" {
  name            = "dxgw-college-cisco-datacenter"
  amazon_side_asn = "64512"
}

resource "aws_dx_gateway_association" "dx_tgw_assoc" {
  dx_gateway_id         = aws_dx_gateway.dx_gw.id
  associated_gateway_id = aws_ec2_transit_gateway.central_hub.id
  allowed_prefixes = [
    "10.0.0.0/16",
    "10.100.0.0/16",
    "10.200.0.0/16"
  ]
}
