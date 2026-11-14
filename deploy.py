import paramiko

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('10.0.0.31', port=22, username='subhan', password='subhan')

cmd = 'cd /var/www/storage/Websites/lootops && rm -rf .next && npm run build && pm2 restart lootops'
stdin, stdout, stderr = ssh.exec_command(cmd)

out = stdout.read().decode('utf-8')
err = stderr.read().decode('utf-8')

print("STDOUT:\n", out)
if err:
    print("STDERR:\n", err)

ssh.close()
