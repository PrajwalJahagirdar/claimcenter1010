package gw.util

uses gw.api.datamodel.DailyClaimTransactionReport
uses gw.api.util.Logger
uses java.io.File
uses java.io.FileWriter
uses java.io.IOException
uses java.util.Date

/**
 * Utility class to export daily claim transaction reports to CSV format.
 * Handles file creation, writing, and error handling for report exports.
 */
class TransactionReportExporter {

  private static final var LOGGER = Logger.forCategory(TransactionReportExporter.Type.Name)
  private static final var DEFAULT_REPORT_DIR = "reports/daily-transactions"
  private static final var DATE_FORMAT = "yyyyMMdd"

  /**
   * Exports a list of report entries to a CSV file.
   * @param reportEntries The list of report entries to export
   * @param reportDate The date for the report (used in filename)
   * @param outputDirectory Optional custom output directory path
   * @return The file path of the exported report
   */
  static function exportToCSV(
    reportEntries : List<DailyClaimTransactionReport>,
    reportDate : Date = null,
    outputDirectory : String = null
  ) : String {
    var targetDate = reportDate ?: Date.Yesterday
    var outputDir = outputDirectory ?: DEFAULT_REPORT_DIR
    var fileName = generateFileName(targetDate)

    try {
      // Create output directory if it doesn't exist
      var directory = new File(outputDir)
      if (!directory.exists()) {
        directory.mkdirs()
        LOGGER.info("Created report directory: ${outputDir}")
      }

      // Create the full file path
      var filePath = new File(directory, fileName).getAbsolutePath()

      // Write the CSV file
      writeCSVFile(filePath, reportEntries)

      LOGGER.info("Successfully exported report to: ${filePath}")
      return filePath

    } catch (ex : IOException) {
      LOGGER.error("Failed to export report to CSV", ex)
      throw new RuntimeException("Failed to export report: ${ex.Message}", ex)
    }
  }

  /**
   * Exports report to CSV and returns the file content as a string.
   * Useful for email attachments or in-memory processing.
   * @param reportEntries The list of report entries to export
   * @return The CSV content as a string
   */
  static function exportToCSVString(reportEntries : List<DailyClaimTransactionReport>) : String {
    var csvContent = new StringBuilder()

    // Write header
    csvContent.append(DailyClaimTransactionReport.getCSVHeader())
    csvContent.append("\n")

    // Write data rows
    for (entry in reportEntries) {
      csvContent.append(entry.toCSVRow())
      csvContent.append("\n")
    }

    return csvContent.toString()
  }

  /**
   * Writes the report entries to a CSV file.
   */
  private static function writeCSVFile(filePath : String, reportEntries : List<DailyClaimTransactionReport>) {
    var writer : FileWriter = null

    try {
      writer = new FileWriter(filePath)

      // Write header
      writer.write(DailyClaimTransactionReport.getCSVHeader())
      writer.write("\n")

      // Write data rows
      for (entry in reportEntries) {
        writer.write(entry.toCSVRow())
        writer.write("\n")
      }

      writer.flush()
      LOGGER.info("Wrote ${reportEntries.size()} entries to ${filePath}")

    } finally {
      if (writer != null) {
        try {
          writer.close()
        } catch (ex : IOException) {
          LOGGER.warn("Error closing file writer", ex)
        }
      }
    }
  }

  /**
   * Generates a filename for the report based on the report date.
   * Format: DailyClaimTransactions_YYYYMMDD.csv
   */
  private static function generateFileName(reportDate : Date) : String {
    var dateStr = reportDate.format(DATE_FORMAT)
    return "DailyClaimTransactions_${dateStr}.csv"
  }

  /**
   * Exports report and sends it via email (placeholder for email integration).
   * This method can be extended to integrate with ClaimCenter's email system.
   * @param reportEntries The list of report entries
   * @param recipients List of email addresses
   * @param reportDate The date for the report
   */
  static function exportAndEmail(
    reportEntries : List<DailyClaimTransactionReport>,
    recipients : List<String>,
    reportDate : Date = null
  ) {
    var targetDate = reportDate ?: Date.Yesterday
    var csvContent = exportToCSVString(reportEntries)

    // Log for now - can be extended to actual email sending
    LOGGER.info("Preparing to email report for ${targetDate} to ${recipients.join(', ')}")
    LOGGER.info("Report contains ${reportEntries.size()} entries")

    // TODO: Integrate with ClaimCenter's email/document production system
    // Example integration points:
    // 1. Use DocumentProduction to create document
    // 2. Use EmailUtil or ActivityPattern to send email
    // 3. Attach CSV as document

    gw.api.system.CCLoggerCategory.APPLICATION.info(
      "Email functionality placeholder - Report ready for ${recipients.size()} recipients"
    )
  }

  /**
   * Archives old report files older than specified days.
   * @param daysToKeep Number of days to keep reports
   * @param reportDirectory The directory containing reports
   */
  static function archiveOldReports(daysToKeep : int = 90, reportDirectory : String = null) {
    var outputDir = reportDirectory ?: DEFAULT_REPORT_DIR
    var directory = new File(outputDir)

    if (!directory.exists() or !directory.isDirectory()) {
      LOGGER.info("Report directory does not exist: ${outputDir}")
      return
    }

    var cutoffDate = Date.Today.addDays(-daysToKeep)
    var cutoffMillis = cutoffDate.Time

    var files = directory.listFiles()
    var archivedCount = 0

    for (file in files) {
      if (file.isFile() and file.getName().endsWith(".csv")) {
        var lastModified = new Date(file.lastModified())
        if (lastModified.Time < cutoffMillis) {
          if (file.delete()) {
            LOGGER.info("Archived (deleted) old report: ${file.getName()}")
            archivedCount++
          } else {
            LOGGER.warn("Failed to delete old report: ${file.getName()}")
          }
        }
      }
    }

    LOGGER.info("Archived ${archivedCount} old report files")
  }
}
