# SSH Public Key On macOS

## Your Current Public Key

Your SSH public key is located at:

```text
/Users/lin.pengpeng/.ssh/id_rsa.pub
```

The same path using your home-directory shortcut is:

```text
~/.ssh/id_rsa.pub
```

## Display Or Copy The Key

Print the public key in Terminal:

```bash
cat ~/.ssh/id_rsa.pub
```

Copy the public key directly to the macOS clipboard:

```bash
pbcopy < ~/.ssh/id_rsa.pub
```

Paste that copied value into a source-control service when it asks for an SSH public key.

## Important Security Difference

| File | Safe to share? | Purpose |
| --- | --- | --- |
| `~/.ssh/id_rsa.pub` | Yes | Your public key, which services use to identify your machine. |
| `~/.ssh/id_rsa` | No | Your private key, which proves your identity and must remain private. |

Never upload, paste, email, or commit `~/.ssh/id_rsa`.

## Find Other Public Keys

If you create additional SSH keys, their public-key files normally end in `.pub`. List them with:

```bash
find ~/.ssh -maxdepth 1 -type f -name '*.pub' -print
```

For a new key, prefer the modern Ed25519 algorithm when the destination supports it:

```bash
ssh-keygen -t ed25519 -C "your-email@example.com"
```

This creates a private key and matching `.pub` public key. Choose a meaningful passphrase and keep the private key on your machine.

## Set Up A New Laptop

Complete these steps on each new laptop. Create a new key pair for the laptop instead of copying a private key from another computer.

### 1. Check For An Existing Key

```bash
find ~/.ssh -maxdepth 1 -type f -name '*.pub' -print
```

If the new laptop already has an approved key you intend to use, skip to **Add The Key To The SSH Agent**. Do not overwrite an existing private key unless you are certain it is no longer needed.

### 2. Create A New Ed25519 Key

Replace the email address with the one associated with your source-control account:

```bash
ssh-keygen -t ed25519 -C "your-email@example.com"
```

At the file-location prompt, press Enter to accept the default `~/.ssh/id_ed25519`. Choose a passphrase when prompted. This creates:

| File | Purpose |
| --- | --- |
| `~/.ssh/id_ed25519` | Private key. Keep it only on your laptop. |
| `~/.ssh/id_ed25519.pub` | Public key. Add this to GitHub, Azure DevOps, or another approved service. |

### 3. Add The Key To The macOS SSH Agent

Start the agent and store the key passphrase in the macOS Keychain:

```bash
eval "$(ssh-agent -s)"
ssh-add --apple-use-keychain ~/.ssh/id_ed25519
```

To make the key load automatically, open the SSH configuration file:

```bash
nano ~/.ssh/config
```

Add the following entry without removing any existing host-specific settings:

```text
Host *
  AddKeysToAgent yes
  UseKeychain yes
  IdentityFile ~/.ssh/id_ed25519
```

Save the file, then set restrictive permissions:

```bash
chmod 700 ~/.ssh
chmod 600 ~/.ssh/config
```

### 4. Copy The New Public Key

```bash
pbcopy < ~/.ssh/id_ed25519.pub
```

The public key is now on your clipboard. Paste it as a single line; do not add extra spaces or line breaks.

### 5. Add It To Your Source-Control Account

#### GitHub

1. Open **GitHub -> profile picture -> Settings -> SSH and GPG keys**.
2. Choose **New SSH key**.
3. Give the key a descriptive title, such as `Work MacBook 2026`.
4. Choose **Authentication Key**, paste the public key, and select **Add SSH key**.

#### Azure DevOps

1. Open Azure DevOps and select the user/avatar menu in the upper-right corner.
2. Choose **SSH public keys**, then **New Key**.
3. Enter a descriptive key name and paste the public key into **Public Key Data**.
4. Save the key.

### 6. Test The Connection

```bash
ssh -T git@github.com
ssh -T git@ssh.dev.azure.com
```

GitHub should confirm authentication without providing shell access. Azure DevOps normally reports that shell access is not supported; that message confirms the SSH connection reached Azure DevOps.

## Official References

- [Generate an SSH key and add it to the ssh-agent on macOS](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/generating-a-new-ssh-key-and-adding-it-to-the-ssh-agent?platform=mac)
- [Add an SSH key to GitHub](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/adding-a-new-ssh-key-to-your-github-account?platform=mac)
- [Use SSH key authentication with Azure Repos](https://learn.microsoft.com/en-us/azure/devops/repos/git/use-ssh-keys-to-authenticate?view=azure-devops)
