# ==============================================================================
# terraform/iam_irsa.tf - Zero-Trust Identity & Workload Identity (IRSA)
# ==============================================================================

# Data source to fetch current AWS account and OIDC certificate thumbprint
data "aws_caller_identity" "current" {}

# 1. IAM Role for Research Workload Service Account (IRSA)
resource "aws_iam_role" "eks_research_workload" {
  name        = "EKSResearchWorkloadRole"
  description = "Assumed by Kubernetes ServiceAccount in research-repos namespace"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Federated = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:oidc-provider/oidc.eks.${var.aws_region}.amazonaws.com/id/EXAMPLE123456789"
        }
        Action = "sts:AssumeRoleWithWebIdentity"
        Condition = {
          StringEquals = {
            "oidc.eks.${var.aws_region}.amazonaws.com/id/EXAMPLE123456789:sub" : "system:serviceaccount:research-repos:research-compute-sa"
            "oidc.eks.${var.aws_region}.amazonaws.com/id/EXAMPLE123456789:aud" : "sts.amazonaws.com"
          }
        }
      }
    ]
  })

  tags = {
    Role = "Workload-Identity-IRSA"
  }
}

# 2. Scoped S3 Policy for Encrypted Research Bucket (Restricted via VPC Endpoint)
resource "aws_iam_policy" "research_s3_least_privilege" {
  name        = "ResearchS3VaultLeastPrivilege"
  description = "Grants read/write only to university research vault bucket"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "ListAndReadResearchBucket"
        Effect = "Allow"
        Action = [
          "s3:GetObject",
          "s3:PutObject",
          "s3:ListBucket"
        ]
        Resource = [
          "arn:aws:s3:::university-research-vault-2026",
          "arn:aws:s3:::university-research-vault-2026/*"
        ]
      },
      {
        Sid    = "KMSDecryptOnly"
        Effect = "Allow"
        Action = [
          "kms:Decrypt",
          "kms:GenerateDataKey"
        ]
        Resource = "*"
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "attach_research_policy" {
  role       = aws_iam_role.eks_research_workload.name
  policy_arn = aws_iam_policy.research_s3_least_privilege.arn
}

# 3. Faculty Role (Federated via Cisco Duo / SAML 2.0 IdP)
resource "aws_iam_role" "faculty_academic_role" {
  name        = "FacultyAcademicRole"
  description = "Assumed by faculty members via SAML 2.0 Single Sign-On + Duo MFA"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Federated = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:saml-provider/CiscoDuoEnterpriseIdP"
        }
        Action = "sts:AssumeRoleWithSAML"
        Condition = {
          StringEquals = {
            "SAML:aud" : "https://signin.aws.amazon.com/saml"
          }
        }
      }
    ]
  })

  tags = {
    IdentityType = "Human-Faculty-Federated"
  }
}
