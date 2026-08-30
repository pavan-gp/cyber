# ==============================================================================
# terraform/waf_shield.tf - AWS WAFv2 WebACL & DDoS Shield Protection
# ==============================================================================

resource "aws_wafv2_web_acl" "ingress_web_acl" {
  name        = "cisco-campus-ingress-waf"
  description = "L7 Web Application Firewall protecting Teaching & LMS Portals"
  scope       = "REGIONAL"

  default_action {
    allow {}
  }

  # 1. Rate Limiting Rule: Max 1000 requests per 5 minutes per IP
  rule {
    name     = "RateLimitPerIP"
    priority = 1

    action {
      block {}
    }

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

  # 2. AWS Managed Rules: Core Rule Set (OWASP Top 10)
  rule {
    name     = "AWSManagedRulesCommonRuleSet"
    priority = 2

    override_action {
      none {}
    }

    statement {
      managed_rule_group_statement {
        name        = "AWSManagedRulesCommonRuleSet"
        vendor_name = "AWS"
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "AWSManagedCommonRules"
      sampled_requests_enabled   = true
    }
  }

  # 3. AWS Managed Rules: Known Bad Inputs / Exploits
  rule {
    name     = "AWSManagedRulesKnownBadInputs"
    priority = 3

    override_action {
      none {}
    }

    statement {
      managed_rule_group_statement {
        name        = "AWSManagedRulesKnownBadInputsRuleSet"
        vendor_name = "AWS"
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "AWSManagedBadInputs"
      sampled_requests_enabled   = true
    }
  }

  # 4. SQL Injection Protection Rule Set
  rule {
    name     = "AWSManagedRulesSQLi"
    priority = 4

    override_action {
      none {}
    }

    statement {
      managed_rule_group_statement {
        name        = "AWSManagedRulesSQLiRuleSet"
        vendor_name = "AWS"
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "AWSManagedSQLi"
      sampled_requests_enabled   = true
    }
  }

  visibility_config {
    cloudwatch_metrics_enabled = true
    metric_name                = "CampusIngressWAFMetrics"
    sampled_requests_enabled   = true
  }

  tags = {
    Layer = "Edge-Ingress-WAF"
  }
}
