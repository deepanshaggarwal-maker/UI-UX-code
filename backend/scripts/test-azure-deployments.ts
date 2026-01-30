import https from 'https'
import dotenv from 'dotenv'

dotenv.config()

const baseURL = process.env.FOUNDRY_BASE_URL || 'https://adm-b-mj92a2dq-eastus2.openai.azure.com/openai/v1'
const apiKey = process.env.FOUNDRY_API_KEY || ''

// Test various deployment names
const deploymentsToTest = [
  'gpt-4o',
  'gpt-4',
  'gpt-35-turbo',
  'gpt-3.5-turbo',
  'gpt-4-turbo',
  'gpt-5',
  'chat',
  'default',
]

async function testDeployment(deploymentName: string): Promise<void> {
  return new Promise((resolve, _reject) => {
    const apiVersion = '2024-08-01-preview'
    const url = new URL(baseURL)
    const path = `/openai/deployments/${deploymentName}/chat/completions?api-version=${apiVersion}`
    
    const postData = JSON.stringify({
      messages: [{ role: 'user', content: 'Say OK' }],
      max_tokens: 10,
    })

    const options = {
      hostname: url.hostname,
      path: path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': apiKey,
        'Content-Length': Buffer.byteLength(postData),
      },
    }

    const req = https.request(options, (res) => {
      let data = ''
      res.on('data', (chunk) => {
        data += chunk
      })
      res.on('end', () => {
        if (res.statusCode === 200) {
          console.log(`✅ ${deploymentName}: Working!`)
          try {
            const response = JSON.parse(data)
            console.log(`   Response: ${response.choices?.[0]?.message?.content || 'No content'}`)
          } catch (_e) {
            console.log(`   Raw response: ${data.substring(0, 100)}`)
          }
          resolve()
        } else {
          console.log(`❌ ${deploymentName}: ${res.statusCode} ${res.statusMessage}`)
          console.log(`   Error: ${data}`)
          resolve()
        }
      })
    })

    req.on('error', (e) => {
      console.log(`❌ ${deploymentName}: Network error - ${e.message}`)
      resolve()
    })

    req.write(postData)
    req.end()
  })
}

async function main() {
  console.log('🔍 Testing Azure OpenAI deployments...\n')
  console.log(`Base URL: ${baseURL}\n`)

  for (const deployment of deploymentsToTest) {
    await testDeployment(deployment)
  }

  console.log('\n✅ Test complete!')
}

main().catch(console.error)
