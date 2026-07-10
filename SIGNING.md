# Code Signing

Windows SmartScreen warnings disappear once the `.exe` is code-signed.

## Free: SignPath Foundation (for open-source)

[SignPath Foundation](https://signpath.org/) offers free code signing for qualifying open-source projects.

1. Go to [signpath.org](https://signpath.org/) and click **Apply for Free Code Signing**
2. Provide your repo URL, download page, and description
3. Once approved, integrate their GitHub Action into your workflow

## Paid: Traditional certificate

Buy a `.pfx` from DigiCert/Sectigo (~$200–500/yr), place it as `cert.pfx` in the project root, then:

```powershell
$env:CSC_KEY_PASSWORD = "your-password"
npm run dist:win
```

## Paid: Azure Artifact Signing ($9.99/mo)

Microsoft's cloud signing service — no local certs needed.

```powershell
# Install the extension
az extension add --name trustedsigning

# Create signing resource
az trustedsigning create -n TinyNoteSign -l eastus -g TinyNoteRG --sku Basic

# Sign with signtool
signtool sign /v /fd SHA256 /tr http://timestamp.acs.microsoft.com /td SHA256 ^
  /dlib "C:\Program Files (x86)\Windows Kits\10\bin\10.0.22621.0\x64\Azure.CodeSigning.Dlib.dll" ^
  /dm "?SubjectName=TinyNote" /q dist\TinyNote*.exe
```
