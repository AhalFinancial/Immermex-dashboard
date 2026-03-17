#!/usr/bin/env node
import { Command } from 'commander'
import { parseBudgetFileAsync, setDryRun } from './lib/budget-parser.js'
import { createDbClient } from './lib/db-client.js'

const program = new Command()

program
  .name('load-budget')
  .description('Load budget scenarios from Excel file into database')
  .requiredOption('-f, --file <path>', 'Path to budget Excel file')
  .option('-y, --year <year>', 'Budget year (auto-detect from Excel if omitted)')
  .option('--dry-run', 'Parse and validate without loading to database', false)
  .parse()

const options = program.opts()

async function main() {
  try {
    // Step 1: Parse budget file
    console.log(`Parsing budget file: ${options.file}`)
    if (options.dryRun) setDryRun(true)
    const year = options.year ? parseInt(options.year) : undefined
    const { scenarios, targets, summary } = await parseBudgetFileAsync(options.file, year)

    // Step 2: If dry-run, print summary and exit
    if (options.dryRun) {
      console.log('\n=== DRY RUN SUMMARY ===\n')
      console.log(`Budget year: ${summary.year}`)
      console.log(`\nScenarios found: ${summary.scenarioCount}`)
      console.log(`Total budget rows: ${scenarios.length}`)
      console.log(`\nMetrics extracted:`)
      for (const metric of summary.metricNames) {
        console.log(`  - ${metric}`)
      }
      console.log(`\nSales targets: ${targets.length} rows`)
      console.log(`\nDry run complete - no data loaded to database.`)
      process.exit(0)
    }

    // Step 3: Create DB client
    const supabase = createDbClient()

    // Step 4: Call load_budget_batch RPC
    console.log('\nLoading budget data to database...')
    const { data, error } = await supabase.rpc('load_budget_batch', {
      p_budget_data: scenarios,
      p_targets_data: targets,
    })

    if (error) {
      throw new Error(`Database error: ${error.message}`)
    }

    // Step 5: Print success message
    console.log('\n=== LOAD COMPLETE ===\n')
    console.log(`Budget rows inserted: ${scenarios.length}`)
    console.log(`Sales target rows inserted: ${targets.length}`)
    console.log(`\nBudget data successfully loaded for year ${summary.year}.`)
    process.exit(0)
  } catch (err) {
    console.error('\n❌ ERROR:', err instanceof Error ? err.message : String(err))
    process.exit(1)
  }
}

main()
