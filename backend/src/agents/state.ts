import { Annotation } from '@langchain/langgraph'
import { uiMessageReducer } from '@langchain/langgraph-sdk/react-ui/server'

// Agent state will use Annotation.Root pattern from LangGraph
export const AgentState = Annotation.Root({
  messages: Annotation<any[]>({
    reducer: (state, update) => [...state, ...update],
    default: () => [],
  }),
  ui: Annotation<any[]>({
    reducer: uiMessageReducer,
    default: () => [],
  }),
  componentRegistry: Annotation<any>({
    reducer: (state, update) => ({ ...state, ...update }),
    default: () => ({}),
  }),
  generationContext: Annotation<any>({
    reducer: (state, update) => ({ ...state, ...update }),
    default: () => ({}),
  }),
})

export type AgentStateType = typeof AgentState.State
