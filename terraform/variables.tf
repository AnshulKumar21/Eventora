variable "aws_region" {
  description = "AWS region to deploy the MERN Event Management infrastructure"
  type        = string
  default     = "ap-south-1"
}

variable "project_name" {
  description = "Project identifier used for tagging AWS resources"
  type        = string
  default     = "mern-event-mgmt"
}

variable "environment" {
  description = "Deployment environment"
  type        = string
  default     = "prod"
}

variable "instance_name" {
  description = "Name tag for the EC2 instance"
  type        = string
  default     = "mern-event-prod-ec2"
}

variable "instance_type" {
  description = "EC2 instance type"
  type        = string
  default     = "t3.small"
}

variable "root_volume_size" {
  description = "Root EBS volume size in GB"
  type        = number
  default     = 20
}

variable "ssh_key_name" {
  description = "Existing AWS EC2 Key Pair name for SSH access"
  type        = string
  default     = "event-devops-key"
}

variable "ssh_allowed_cidr" {
  description = "CIDR block allowed to connect via SSH (port 22)"
  type        = string
  default     = "0.0.0.0/0"
}

variable "nagios_allowed_cidr" {
  description = "CIDR block allowed to query Nagios NRPE (port 5666)"
  type        = string
  default     = "0.0.0.0/0"
}
