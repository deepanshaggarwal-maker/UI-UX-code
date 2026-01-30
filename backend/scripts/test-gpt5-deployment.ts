import https from 'https'
import dotenv from 'dotenv'

dotenv.config()

const baseURL = process.env.FOUNDRY_BASE_URL || 'https://adm-b-mj92a2dq-eastus2.openai.azure.com/openai/v1'
const apiKey = process.env.FOUNDRY_API_KEY || ''

async function testDeployment(deploymentName: string): Promise<void> {
  return new Promise((resolve) => {
    const apiVersion = '2024-08-01-preview'
    const url = new URL(baseURL)
    const path = `/openai/deployments/${deploymentName}/chat/completions?api-version=${apiVersion}`
    
    const postData = JSON.stringify({
      messages: [
        { role: 'system', content: 'You are a helpful assistant.' },
        { role: 'user', content: 'Say "Hello, GPT-5.1!" if you can read this.' }
      ],
      max_completion_tokens: 50,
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

    console.log(`🔍 Testing deployment: ${deploymentName}\n`)
    console.log(`Endpoint: https://${url.hostname}${path}\n`)

    const req = https.request(options, (res) => {
      let data = ''
      res.on('data', (chunk) => {
        data += chunk
      })
      res.on('end', () => {
        if (res.statusCode === 200) {
          console.log(`✅ ${deploymentName}: Working!\n`)
          try {
            const response = JSON.parse(data)
            const message = response.choices?.[0]?.message?.content
            console.log(`Response: ${message}\n`)
            console.log(`Model: ${response.model}`)
            console.log(`Usage: ${JSON.stringify(response.usage, null, 2)}`)
          } catch (_e) {
            console.log('Response data:', data)
          }
        } else {
          console.log(`❌ ${deploymentName}: ${res.statusCode} ${res.statusMessage}`)
          console.log(`   Error: ${data}`)
        }
        resolve()
      })
    })

    req.on('error', (e) => {
      console.error(`❌ Request failed: ${e.message}`)
      resolve()
    })

    req.write(postData)
    req.end()
  })
}

async function runTests() {
  console.log('Testing GPT-5.1 deployments...\n')
  await testDeployment('gpt-5.1-chat')
  console.log('\n' + '='.repeat(60) + '\n')
  await testDeployment('gpt-5-mini')
  console.log('\n✅ All tests complete!')
}

runTests()
