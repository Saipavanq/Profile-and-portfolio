<#
  Deploy the static portfolio to S3 + CloudFront.

  First deploy (creates bucket, OAC and distribution):
    .\deploy.ps1 -BucketName my-portfolio-bucket-2026 -Region ap-south-1 -AccountId 123456789012

  Later deploys (reuse an existing distribution):
    .\deploy.ps1 -BucketName my-portfolio-bucket-2026 -DistributionId EXXXXXXXXXXXXX

  Requires AWS CLI v2 and configured credentials (aws configure).
#>
param(
  [Parameter(Mandatory = $true)][string]$BucketName,
  [string]$Region = "us-east-1",
  [string]$DistributionId = "",
  [string]$Profile = ""
)

$ErrorActionPreference = "Stop"
$aws = @()
if ($Profile) { $aws += @("--profile", $Profile) }

function Invoke-Aws {
  param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Arguments)
  & aws @aws @Arguments
  if ($LASTEXITCODE -ne 0) { throw "AWS CLI failed: aws $($Arguments -join ' ')" }
}

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

Write-Host "`n[1/6] Checking S3 bucket '$BucketName'..." -ForegroundColor Cyan
& aws @aws s3api head-bucket --bucket $BucketName 2>$null
if ($LASTEXITCODE -ne 0) {
  if ($Region -eq "us-east-1") {
    Invoke-Aws s3api create-bucket --bucket $BucketName --region $Region
  } else {
    Invoke-Aws s3api create-bucket --bucket $BucketName --region $Region --create-bucket-configuration "LocationConstraint=$Region"
  }
  Write-Host "      Created bucket." -ForegroundColor Green
} else {
  Write-Host "      Bucket already exists." -ForegroundColor Green
}

Invoke-Aws s3api put-public-access-block --bucket $BucketName --public-access-block-configuration "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"
Invoke-Aws s3api put-bucket-versioning --bucket $BucketName --versioning-configuration "Status=Enabled"

if (-not $DistributionId) {
  Write-Host "`n[2/6] Creating CloudFront Origin Access Control..." -ForegroundColor Cyan
  $oacName = "portfolio-oac-$BucketName"
  $oacId = (& aws @aws cloudfront origin-access-control create --origin-access-control-config "Name=$oacName,Description=Private S3 origin for portfolio,SigningProtocol=sigv4,SigningBehavior=always,OriginAccessControlOriginType=s3" --query "OriginAccessControl.Id" --output text)
  if ($LASTEXITCODE -ne 0 -or -not $oacId) { throw "Could not create Origin Access Control" }

  Write-Host "`n[3/6] Creating CloudFront distribution (this takes a few minutes)..." -ForegroundColor Cyan
  $originId = "S3-$BucketName"
  $config = @{
    CallerReference = "portfolio-$( [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() )"
    Comment         = "Sai Pavan portfolio"
    Enabled         = $true
    DefaultRootObject = "index.html"
    PriceClass      = "PriceClass_100"
    Origins = @{
      Quantity = 1
      Items = @(@{
        Id = $originId
        DomainName = "$BucketName.s3.$Region.amazonaws.com"
        OriginAccessControlId = $oacId
        S3OriginConfig = @{ OriginAccessIdentity = "" }
      })
    }
    DefaultCacheBehavior = @{
      TargetOriginId = $originId
      ViewerProtocolPolicy = "redirect-to-https"
      AllowedMethods = @{ Quantity = 2; Items = @("GET", "HEAD") }
      CachedMethods = @{ Quantity = 2; Items = @("GET", "HEAD") }
      ForwardedValues = @{ QueryString = $false; Cookies = @{ Forward = "none" } }
      MinTTL = 0
      DefaultTTL = 86400
      MaxTTL = 31536000
      Compress = $true
    }
    CustomErrorResponses = @{
      Quantity = 2
      Items = @(
        @{ ErrorCode = 403; ResponseCode = 404; ResponsePagePath = "/index.html"; ErrorCachingMinTTL = 0 },
        @{ ErrorCode = 404; ResponseCode = 404; ResponsePagePath = "/index.html"; ErrorCachingMinTTL = 0 }
      )
    }
    ViewerCertificate = @{ CloudFrontDefaultCertificate = $true }
  }
  $json = $config | ConvertTo-Json -Depth 12
  $configPath = Join-Path $env:TEMP "portfolio-cloudfront-config.json"
  [System.IO.File]::WriteAllText($configPath, $json, (New-Object System.Text.UTF8Encoding($false)))

  $DistributionId = (& aws @aws cloudfront create-distribution --distribution-config "file://$configPath" --query "Distribution.Id" --output text)
  if ($LASTEXITCODE -ne 0 -or -not $DistributionId) { throw "Could not create CloudFront distribution" }
  Write-Host "      Distribution: $DistributionId" -ForegroundColor Green
} else {
  Write-Host "`n[2-3/6] Using existing distribution $DistributionId" -ForegroundColor Green
}

Write-Host "`n[4/6] Granting CloudFront read access to the bucket..." -ForegroundColor Cyan
$accountId = (& aws @aws sts get-caller-identity --query "Account" --output text)
$policy = @{
  Version = "2012-10-17"
  Statement = @(@{
    Sid = "AllowCloudFrontServicePrincipal"
    Effect = "Allow"
    Principal = @{ Service = "cloudfront.amazonaws.com" }
    Action = "s3:GetObject"
    Resource = "arn:aws:s3:::$BucketName/*"
    Condition = @{ StringEquals = @{ "AWS:SourceArn" = "arn:aws:cloudfront::$accountId`:distribution/$DistributionId" } }
  })
} | ConvertTo-Json -Depth 8
$policyPath = Join-Path $env:TEMP "portfolio-bucket-policy.json"
[System.IO.File]::WriteAllText($policyPath, $policy, (New-Object System.Text.UTF8Encoding($false)))
Invoke-Aws s3api put-bucket-policy --bucket $BucketName --policy "file://$policyPath"

Write-Host "`n[5/6] Uploading site files..." -ForegroundColor Cyan
Invoke-Aws s3 sync . "s3://$BucketName" --delete --exclude "deploy.ps1" --exclude "README.md" --exclude ".git/*" --exclude "*.tmp"
Invoke-Aws s3 cp index.html "s3://$BucketName/index.html" --cache-control "no-cache, must-revalidate" --content-type "text/html"
Invoke-Aws s3 cp styles.css "s3://$BucketName/styles.css" --cache-control "public, max-age=86400" --content-type "text/css"
Invoke-Aws s3 cp script.js "s3://$BucketName/script.js" --cache-control "public, max-age=86400" --content-type "application/javascript"
Invoke-Aws s3 cp data.js "s3://$BucketName/data.js" --cache-control "public, max-age=86400" --content-type "application/javascript"

Write-Host "`n[6/6] Invalidating CloudFront cache..." -ForegroundColor Cyan
Invoke-Aws cloudfront create-invalidation --distribution-id $DistributionId --paths "/*" | Out-Null

$domain = (& aws @aws cloudfront get-distribution --id $DistributionId --query "Distribution.DomainName" --output text)
Write-Host "`nDone. Site URL: https://$domain" -ForegroundColor Green
Write-Host "Save this DistributionId for next time: $DistributionId`n" -ForegroundColor Yellow
