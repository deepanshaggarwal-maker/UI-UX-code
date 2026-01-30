/**
 * Migration: Update ChartComponent and AccumulationChartComponent examples
 * 
 * Adds proper <Inject services={[...]} /> to chart component examples and guidelines
 * to prevent runtime errors due to missing service injection.
 */

import { getDatabase } from '../db/sqlite'
import { logger } from '../../utils/logger'

export function migrateChartComponentInjectServices(): void {
  const db = getDatabase()
  
  try {
    // Update ChartComponent with proper Inject example
    const chartExamples = JSON.stringify([
      '<ChartComponent primaryXAxis={{ valueType: "Category" }} title="Sales Report"><Inject services={[Category, LineSeries, Legend]} /><SeriesCollectionDirective><SeriesDirective dataSource={data} xName="month" yName="sales" type="Line" /></SeriesCollectionDirective></ChartComponent>'
    ])
    
    const chartResult = db.prepare(`
      UPDATE component_registry
      SET 
        usage_guidelines = 'A comprehensive charting component with multiple chart types. Use for data visualization with various chart types (line, bar, pie, etc.). CRITICAL: Always inject required services - axis type services (Category, DateTime, etc.) and series type services (ColumnSeries, LineSeries, etc.).',
        examples = ?
      WHERE component_name = 'ChartComponent'
    `).run(chartExamples)
    
    // Update AccumulationChartComponent with proper Inject example
    const accChartExamples = JSON.stringify([
      '<AccumulationChartComponent title="Market Share" tooltip={{ enable: true }}><Inject services={[PieSeries, AccumulationLegend, AccumulationDataLabel, AccumulationTooltip]} /><AccumulationSeriesCollectionDirective><AccumulationSeriesDirective dataSource={data} xName="category" yName="value" type="Pie" dataLabel={{ visible: true, name: "category", position: "Inside" }} /></AccumulationSeriesCollectionDirective></AccumulationChartComponent>'
    ])
    
    const accChartResult = db.prepare(`
      UPDATE component_registry
      SET 
        usage_guidelines = 'Pie, doughnut, pyramid, and funnel charts. Use for part-to-whole visualizations and conversion funnels. CRITICAL: Always inject required services - PieSeries (for pie charts), AccumulationLegend (for legend), AccumulationDataLabel (for labels), AccumulationTooltip (for tooltips). NOTE: The tooltip prop goes on AccumulationChartComponent, NOT on AccumulationSeriesDirective.',
        examples = ?
      WHERE component_name = 'AccumulationChartComponent'
    `).run(accChartExamples)
    
    logger.info('Migration completed: Updated chart component examples with Inject services', {
      chartUpdated: chartResult.changes,
      accChartUpdated: accChartResult.changes
    })
    
    if (chartResult.changes === 0 || accChartResult.changes === 0) {
      logger.warn('Some chart components were not found or already up to date')
    }
  } catch (error) {
    logger.error('Migration failed', error)
    throw error
  }
}

// Run migration when executed directly
const isDirectExecution = process.argv[1]?.includes('005-update-chart-inject-services')
if (isDirectExecution) {
  try {
    migrateChartComponentInjectServices()
    console.log('✅ Migration 005 completed successfully')
    process.exit(0)
  } catch (error) {
    console.error('❌ Migration 005 failed:', error)
    process.exit(1)
  }
}
