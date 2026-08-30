# ==============================================================================
# terraform/kms_logging.tf - KMS Encryption & Immutable WORM Audit Logging
# ==============================================================================

# 1. AWS KMS Customer Managed Key (CMK) for Research Repositories
resource "aws_kms_key" "research_data_vault_key" {
  description             = "CMK for Encrypted University Research Vault with automated rotation"
  deletion_window_in_days = 30
  enable_key_rotation     = true

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "EnableRootIAMAccess"
        Effect = "Allow"
        Principal = {
          AWS = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:root"
        }
        Action   = "kms:*"
        Resource = "*"
      },
      {
        Sid    = "AllowEKSWorkloadDecryption"
        Effect = "Allow"
        Principal = {
          AWS = aws_iam_role.eks_research_workload.arn
        }
        Action = [
          "kms:Decrypt",
          "kms:DescribeKey",
          "kms:GenerateDataKey*"
        ]
        Resource = "*"
      }
    ]
  })

  tags = {
    Name = "kms-key-research-vault"
  }
}

resource "aws_kms_alias" "research_vault_alias" {
  name          = "alias/university-research-vault"
  target_key_id = aws_kms_key.research_data_vault_key.key_id
}

# 2. Immutable S3 Bucket for VPC Flow Logs & Audit Trails (Object Lock WORM)
resource "aws_s3_bucket" "audit_flow_logs" {
  bucket        = "cisco-hybrid-audit-logs-${data.aws_caller_identity.current.account_id}"
  force_destroy = false

  object_lock_enabled = true

  tags = {
    Compliance = "WORM-Immutable-Audit"
    Retention  = "7-Years"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "audit_logs_encryption" {
  bucket = aws_s3_bucket.audit_flow_logs.id

  rule {
    apply_server_side_encryption_by_default {
      kms_master_key_id = aws_kms_key.research_data_vault_key.arn
      sse_algorithm     = "aws:kms"
    }
  }
}
