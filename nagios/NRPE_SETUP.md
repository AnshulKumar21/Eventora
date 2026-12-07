# Nagios Core & NRPE Setup Notes (`mern-event-prod-ec2`)

## 1. EC2 Target Host (Automated by Ansible)
`ansible/site.yml` automatically configures NRPE on the Ubuntu 22.04 EC2 instance:
- Installs `nagios-nrpe-server` and `nagios-plugins`
- Adds `NAGIOS_SERVER_IP` to `allowed_hosts` in `/etc/nagios/nrpe.cfg`
- Writes `command[check_disk]=/usr/lib/nagios/plugins/check_disk -w 20% -c 10% -p /` in `/etc/nagios/nrpe.d/eventapp.cfg` (alongside default `check_load`)
- Terraform `security.tf` (`mern-event-mgmt-prod-sg`) allows inbound TCP port `5666` for NRPE and port `80` for HTTP checks.

## 2. Nagios Core Monitoring Server Setup
On your Nagios Core server (Ubuntu/Linux):

1. Ensure the `check_nrpe` plugin is installed and defined in `/usr/local/nagios/etc/objects/commands.cfg` (if not already present):
   ```cfg
   define command {
       command_name    check_nrpe
       command_line    $USER1$/check_nrpe -H $HOSTADDRESS$ -c $ARG1$
   }
   ```

2. Copy `nagios/eventapp_host.cfg` to `/usr/local/nagios/etc/objects/eventapp_host.cfg` and replace `<EC2_PUBLIC_IP>` with your EC2 public IP (`terraform output public_ip`):
   ```bash
   sudo cp nagios/eventapp_host.cfg /usr/local/nagios/etc/objects/eventapp_host.cfg
   sudo sed -i "s/<EC2_PUBLIC_IP>/<YOUR_EC2_IP>/g" /usr/local/nagios/etc/objects/eventapp_host.cfg
   ```

3. Register the file in `/usr/local/nagios/etc/nagios.cfg`:
   ```cfg
   cfg_file=/usr/local/nagios/etc/objects/eventapp_host.cfg
   ```

4. Validate the Nagios configuration and restart Nagios:
   ```bash
   sudo /usr/local/nagios/bin/nagios -v /usr/local/nagios/etc/nagios.cfg
   sudo systemctl restart nagios
   ```

5. Quick manual NRPE & HTTP verification from the Nagios server:
   ```bash
   /usr/local/nagios/libexec/check_http -H <YOUR_EC2_IP> -p 80 -u /api/health -s "UP"
   /usr/local/nagios/libexec/check_nrpe -H <YOUR_EC2_IP> -c check_load
   /usr/local/nagios/libexec/check_nrpe -H <YOUR_EC2_IP> -c check_disk
   ```
