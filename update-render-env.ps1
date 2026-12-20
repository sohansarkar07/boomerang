# Update Render.com environment variable for ESCROW_CONTRACT_ID
# You need to get your Render API key from: https://dashboard.render.com/u/settings

$RENDER_API_KEY = Read-Host "Enter your Render API Key"
$SERVICE_ID = "srv-ctbnhbggph6c73941s1g"
$NEW_CONTRACT_ID = "CDJBCE4MH45BV7KOS4T6ACD5ZQRGR2TE7PEX5FSFGSEJX6EXM47Y5CVO"

Write-Host "Fetching current environment variables..."

$headers = @{
    "Authorization" = "Bearer $RENDER_API_KEY"
    "Content-Type" = "application/json"
}

try {
    # Get current env vars
    $response = Invoke-RestMethod -Uri "https://api.render.com/v1/services/$SERVICE_ID/env-vars" -Headers $headers -Method Get
    
    Write-Host "Current environment variables:"
    $response.envVars | Where-Object { $_.key -like "*CONTRACT*" } | Format-Table key, value
    
    # Find the ESCROW_CONTRACT_ID env var
    $escrowEnvVar = $response.envVars | Where-Object { $_.key -eq "ESCROW_CONTRACT_ID" }
    
    if ($escrowEnvVar) {
        Write-Host "`nUpdating ESCROW_CONTRACT_ID to: $NEW_CONTRACT_ID"
        
        # Update the env var
        $updateBody = @{
            key = "ESCROW_CONTRACT_ID"
            value = $NEW_CONTRACT_ID
        } | ConvertTo-Json
        
        $updateResponse = Invoke-RestMethod -Uri "https://api.render.com/v1/services/$SERVICE_ID/env-vars/$($escrowEnvVar.id)" -Headers $headers -Method Put -Body $updateBody
        
        Write-Host "✅ Successfully updated ESCROW_CONTRACT_ID!"
        Write-Host "Render will automatically redeploy the service."
        Write-Host "Wait ~2 minutes for the deployment to complete."
    } else {
        Write-Host "⚠️  ESCROW_CONTRACT_ID not found. Creating new env var..."
        
        # Create new env var
        $createBody = @{
            envVars = @(
                @{
                    key = "ESCROW_CONTRACT_ID"
                    value = $NEW_CONTRACT_ID
                }
            )
        } | ConvertTo-Json -Depth 3
        
        $createResponse = Invoke-RestMethod -Uri "https://api.render.com/v1/services/$SERVICE_ID/env-vars" -Headers $headers -Method Post -Body $createBody
        
        Write-Host "✅ Successfully created ESCROW_CONTRACT_ID!"
    }
    
} catch {
    Write-Host "❌ Error: $($_.Exception.Message)"
    Write-Host "`nPlease update manually:"
    Write-Host "1. Go to https://dashboard.render.com"
    Write-Host "2. Open service: boomerang-u8hu"
    Write-Host "3. Go to Environment tab"
    Write-Host "4. Update ESCROW_CONTRACT_ID to:"
    Write-Host "   $NEW_CONTRACT_ID"
}
