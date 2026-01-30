import { createLLM } from '../src/utils/llmProvider'
import { logger } from '../src/utils/logger'

async function testFoundryConnection() {
  console.log('🔍 Testing Foundry LLM connection...\n')

  try {
    // Test with gpt-4o first
    console.log('Testing with gpt-4o:')
    const llm4o = createLLM({ provider: 'foundry', model: 'gpt-4o' })
    const response4o = await llm4o.invoke('Say "Hello from gpt-4o" and nothing else.')
    console.log('✅ gpt-4o response:', response4o.content)
    console.log()

    // Test with gpt-5
    console.log('Testing with gpt-5:')
    try {
      const llm5 = createLLM({ provider: 'foundry', model: 'gpt-5' })
      const response5 = await llm5.invoke('Say "Hello from gpt-5" and nothing else.')
      console.log('✅ gpt-5 is available!')
      console.log('✅ gpt-5 response:', response5.content)
    } catch (error) {
      const err = error instanceof Error ? error.message : String(error)
      if (err.includes('model') || err.includes('not found') || err.includes('does not exist')) {
        console.log('❌ gpt-5 is NOT available')
        console.log('   Error:', err)
      } else {
        console.log('⚠️  Error testing gpt-5:', err)
      }
    }
    console.log()

    // List other common models to test
    console.log('Testing other common models:')
    const modelsToTest = ['gpt-3.5-turbo', 'gpt-4-turbo', 'gpt-4']
    
    for (const model of modelsToTest) {
      try {
        const llm = createLLM({ provider: 'foundry', model })
        const response = await llm.invoke('Respond with just "OK"')
        console.log(`✅ ${model}: Available - ${response.content}`)
      } catch (error) {
        const err = error instanceof Error ? error.message : String(error)
        console.log(`❌ ${model}: Not available - ${err.split('\n')[0]}`)
      }
    }

    console.log('\n✅ Foundry connection test complete!')
  } catch (error) {
    console.error('❌ Foundry connection test failed:', error)
    logger.error('Foundry test failed', error as Error)
  }
}

testFoundryConnection().catch(console.error)
