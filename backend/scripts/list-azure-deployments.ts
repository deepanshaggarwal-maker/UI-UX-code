import https from 'https'
import dotenv from 'dotenv'

dotenv.config()

const baseURL = process.env.FOUNDRY_BASE_URL || 'https://adm-b-mj92a2dq-eastus2.openai.azure.com/openai/v1'
const apiKey = process.env.FOUNDRY_API_KEY || ''

async function listDeployments(): Promise<void> {
  return new Promise((resolve, reject) => {
    const apiVersion = '2023-03-15-preview'
    const url = new URL(baseURL)
    const path = `/openai/deployments?api-version=${apiVersion}`
    
    const options = {
      hostname: url.hostname,
      path: path,
      method: 'GET',
      headers: {
        'api-key': apiKey,
      },
    }

    console.log('🔍 Listing Azure OpenAI deployments...\n')
    console.log(`Endpoint: https://${url.hostname}${path}\n`)

    const req = https.request(options, (res) => {
      let data = ''
      res.on('data', (chunk) => {
        data += chunk
      })
      res.on('end', () => {
        if (res.statusCode === 200) {
          try {
            const response = JSON.parse(data)
            console.log('✅ Available deployments:\n')
            if (response.data && Array.isArray(response.data)) {
              if (response.data.length === 0) {
                console.log('   No deployments found. You need to create deployments in Azure Portal.')
              } else {
                response.data.forEach((deployment: any, index: number) => {
                  console.log(`${index + 1}. Deployment Name: ${deployment.id || deployment.deployment_id}`)
                  console.log(`   Model: ${deployment.model}`)
                  console.log(`   Status: ${deployment.status}`)
                  console.log(`   Created: ${deployment.created_at}\n`)
                })
              }
            } else {
              console.log('Full response:')
              console.log(JSON.stringify(response, null, 2))
            }
          } catch (_e) {
            console.log('Response data:', data)
          }
          resolve()
        } else {
          console.log(`❌ Error: ${res.statusCode} ${res.statusMessage}`)
          console.log(`   Response: ${data}`)
          resolve()
        }
      })
    })

    req.on('error', (e) => {
      console.error(`❌ Request failed: ${e.message}`)
      reject(e)
    })

    req.end()
  })
}

listDeployments()
  .then(() => console.log('\n✅ Done!'))
  .catch((err) => console.error('Error:', err))
