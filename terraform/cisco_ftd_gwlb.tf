# ==============================================================================
# terraform/cisco_ftd_gwlb.tf - AWS Gateway Load Balancer & Cisco FTD Firewall
# ==============================================================================

# 1. AWS Gateway Load Balancer (GWLB) in Inspection Hub VPC
resource "aws_lb" "gwlb_hub" {
  name               = "gwlb-cisco-ftd-hub"
  load_balancer_type = "gateway"
  subnets            = [aws_subnet.hub_fw_az1.id, aws_subnet.hub_fw_az2.id]

  tags = {
    Name = "gwlb-cisco-security-inspection"
  }
}

# 2. GENEVE Target Group for Cisco Secure Firewall (FTD) Appliances (Port 6081)
resource "aws_lb_target_group" "ftd_target_group" {
  name        = "tg-cisco-ftd-geneve"
  port        = 6081
  protocol    = "GENEVE"
  vpc_id      = aws_vpc.hub_inspection.id
  target_type = "instance"

  health_check {
    port     = 80
    protocol = "TCP"
    interval = 10
    timeout  = 5
  }

  tags = {
    Name = "tg-cisco-ftd-pool"
  }
}

resource "aws_lb_listener" "gwlb_listener" {
  load_balancer_arn = aws_lb.gwlb_hub.arn

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.ftd_target_group.arn
  }
}

# 3. GWLB VPC Endpoint Service
resource "aws_vpc_endpoint_service" "gwlb_service" {
  acceptance_required        = false
  gateway_load_balancer_arns = [aws_lb.gwlb_hub.arn]

  tags = {
    Name = "vpce-service-cisco-ftd"
  }
}
