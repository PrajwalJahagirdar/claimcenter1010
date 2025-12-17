package gw.processes

uses gw.api.transaction.DailyTransactionReportGenerator
uses gw.api.datamodel.DailyClaimTransactionReport
uses gw.util.TransactionReportExporter
uses gw.processes.BatchProcessBase
uses java.util.Date
uses java.util.List

/**
 * Batch process to generate daily claim transaction reports.
 *
 * This batch process runs daily to generate a report of all claim transactions
 * that were created or updated on the previous day. The report includes:
 * - New claims created with their transactions
 * - Existing claims with transactions added or updated
 *
 * The report is exported to CSV format and can be configured to send via email.
 *
 * Usage:
 * - Schedule this batch to run daily (typically after midnight)
 * - Configure output directory via batch process parameters
 * - Optionally configure email recipients for automatic distribution
 *
 * Configuration:
 * - BatchProcessType: TC_DAILYCLAIMTRANSACTIONREPORT (needs to be added to typekeys)
 * - Default run time: Daily at 1:00 AM
 * - Report date: Previous day (yesterday)
 * - Output directory: reports/daily-transactions/ (configurable)
 */
@Export
class DailyClaimTransactionReportBatch extends BatchProcessBase {

  // Configuration parameters
  private var _reportDate : Date as ReportDate
  private var _outputDirectory : String as OutputDirectory
  private var _emailRecipients : List<String> as EmailRecipients
  private var _archiveOldReports : boolean as ArchiveOldReports = true
  private var _daysToKeepReports : int as DaysToKeepReports = 90

  construct() {
    super(BatchProcessType.TC_REPORTING)
  }

  /**
   * Main batch process execution method.
   * Generates the report, exports to CSV, and optionally sends via email.
   */
  override function doWork() : void {
    var startTime = Date.CurrentDate

    try {
      OperationsExpected = 4 // Report generation, export, email, archive

      // Step 1: Determine report date (default to yesterday)
      var targetDate = _reportDate ?: Date.Yesterday
      logInfo("Starting Daily Claim Transaction Report for date: ${targetDate}")
      incrementOperationsCompleted()

      // Step 2: Generate report data
      logInfo("Generating report data...")
      var reportEntries = DailyTransactionReportGenerator.generateReport(targetDate)

      if (reportEntries.Empty) {
        logInfo("No transactions found for ${targetDate}. Report generation skipped.")
        incrementOperationsCompleted()
        return
      }

      // Log summary
      var summary = DailyTransactionReportGenerator.getReportSummary(reportEntries)
      logInfo(summary)
      incrementOperationsCompleted()

      // Step 3: Export to CSV
      logInfo("Exporting report to CSV...")
      var filePath = TransactionReportExporter.exportToCSV(
        reportEntries,
        targetDate,
        _outputDirectory
      )
      logInfo("Report exported to: ${filePath}")
      incrementOperationsCompleted()

      // Step 4: Send email if recipients configured
      if (_emailRecipients != null and !_emailRecipients.Empty) {
        logInfo("Preparing to email report to ${_emailRecipients.size()} recipients...")
        TransactionReportExporter.exportAndEmail(
          reportEntries,
          _emailRecipients,
          targetDate
        )
        logInfo("Email sent successfully")
      }

      // Step 5: Archive old reports if enabled
      if (_archiveOldReports) {
        logInfo("Archiving old reports (keeping last ${_daysToKeepReports} days)...")
        TransactionReportExporter.archiveOldReports(_daysToKeepReports, _outputDirectory)
      }
      incrementOperationsCompleted()

      // Calculate execution time
      var endTime = Date.CurrentDate
      var executionTimeSeconds = (endTime.Time - startTime.Time) / 1000
      logInfo("Daily Claim Transaction Report completed successfully in ${executionTimeSeconds} seconds")

    } catch (ex : Exception) {
      logError("Error generating Daily Claim Transaction Report: ${ex.Message}", ex)
      throw ex
    }
  }

  /**
   * Sets the report date (for testing or manual runs).
   * @param date The date to generate the report for
   */
  function setReportDate(date : Date) {
    _reportDate = date
  }

  /**
   * Sets the output directory for the CSV file.
   * @param directory The output directory path
   */
  function setOutputDirectory(directory : String) {
    _outputDirectory = directory
  }

  /**
   * Sets the email recipients for the report.
   * @param recipients List of email addresses
   */
  function setEmailRecipients(recipients : List<String>) {
    _emailRecipients = recipients
  }

  /**
   * Enables or disables archiving of old reports.
   * @param enabled True to archive old reports
   */
  function setArchiveOldReports(enabled : boolean) {
    _archiveOldReports = enabled
  }

  /**
   * Sets the number of days to keep reports before archiving.
   * @param days Number of days
   */
  function setDaysToKeepReports(days : int) {
    _daysToKeepReports = days
  }

  /**
   * Logs an info message with the batch process prefix.
   */
  private function logInfo(message : String) {
    gw.api.system.CCLoggerCategory.BATCH_PROCESS.info("[DailyClaimTransactionReport] ${message}")
  }

  /**
   * Logs an error message with the batch process prefix.
   */
  private function logError(message : String, ex : Exception = null) {
    if (ex != null) {
      gw.api.system.CCLoggerCategory.BATCH_PROCESS.error("[DailyClaimTransactionReport] ${message}", ex)
    } else {
      gw.api.system.CCLoggerCategory.BATCH_PROCESS.error("[DailyClaimTransactionReport] ${message}")
    }
  }
}
