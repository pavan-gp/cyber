# ==============================================================================
# Cisco Virtual Internship 2026 - Cyber Security
# terraform/main.tf - Cloud & Network Infrastructure Providers
# ==============================================================================

terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.30"
    }
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "Cisco-CyberSecurity-Virtual-Internship-2026"
      Environment = "Production-Hybrid-Campus"
      ManagedBy   = "Terraform"
      Security    = "Zero-Trust-Compliant"
    }
  }
}

variable "aws_region" {
  description = "Primary AWS Region for the Hybrid Cloud Deployment"
  type        = string
  default     = "us-east-1"
}

variable "enterprise_asn" {
  description = "BGP Autonomous System Number (ASN) for on-premises Cisco DC"
  type        = string
  default     = "65000"
}
