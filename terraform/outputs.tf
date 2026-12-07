output "instance_id" {
  description = "ID of the provisioned EC2 instance"
  value       = aws_instance.event_app.id
}

output "public_ip" {
  description = "Public IPv4 address of the EC2 instance"
  value       = aws_instance.event_app.public_ip
}

output "public_dns" {
  description = "Public DNS hostname of the EC2 instance"
  value       = aws_instance.event_app.public_dns
}

output "security_group_id" {
  description = "ID of the mern-event-mgmt-prod-sg security group"
  value       = aws_security_group.mern_event_sg.id
}
