package gw.api.transaction

uses gw.api.database.Query
uses gw.api.database.Relop
uses gw.api.datamodel.DailyClaimTransactionReport
uses gw.pl.persistence.core.Bundle
uses java.util.Date
uses java.util.ArrayList
uses java.util.HashSet

/**
 * Utility class to generate daily claim transaction reports.
 * This class queries claims and transactions that were created or updated
 * on a specific date and generates report data.
 */
class DailyTransactionReportGenerator {

  /**
   * Generates a report for transactions on the specified date.
   * @param reportDate The date to generate the report for (defaults to yesterday)
   * @return List of DailyClaimTransactionReport entries
   */
  static function generateReport(reportDate : Date = null) : List<DailyClaimTransactionReport> {
    var targetDate = reportDate ?: Date.Yesterday
    var startOfDay = targetDate.trimToMidnight()
    var endOfDay = startOfDay.addDays(1)

    var reportEntries = new ArrayList<DailyClaimTransactionReport>()
    var processedClaims = new HashSet<String>()

    // Query 1: Find all transactions created or updated on the target date
    var transactionQuery = buildTransactionQuery(startOfDay, endOfDay)
    var transactions = transactionQuery.select()

    gw.api.system.CCLoggerCategory.APPLICATION.info("Found ${transactions.Count} transactions for date ${targetDate}")

    // Process each transaction and group by claim
    for (transaction in transactions) {
      if (transaction.Claim != null) {
        var claim = transaction.Claim
        var isNewClaim = isClaimCreatedOnDate(claim, startOfDay, endOfDay)

        processedClaims.add(claim.PublicID)

        var reportEntry = new DailyClaimTransactionReport(claim, transaction, isNewClaim)
        reportEntries.add(reportEntry)
      }
    }

    gw.api.system.CCLoggerCategory.APPLICATION.info(
      "Generated report with ${reportEntries.size()} transaction entries from ${processedClaims.size()} unique claims"
    )

    return reportEntries
  }

  /**
   * Generates a report for a specific date range.
   * @param startDate The start date (inclusive)
   * @param endDate The end date (exclusive)
   * @return List of DailyClaimTransactionReport entries
   */
  static function generateReportForDateRange(startDate : Date, endDate : Date) : List<DailyClaimTransactionReport> {
    var reportEntries = new ArrayList<DailyClaimTransactionReport>()
    var processedClaims = new HashSet<String>()

    // Query transactions in the date range
    var transactionQuery = buildTransactionQuery(startDate, endDate)
    var transactions = transactionQuery.select()

    gw.api.system.CCLoggerCategory.APPLICATION.info(
      "Found ${transactions.Count} transactions for date range ${startDate} to ${endDate}"
    )

    // Process each transaction
    for (transaction in transactions) {
      if (transaction.Claim != null) {
        var claim = transaction.Claim
        var isNewClaim = isClaimCreatedOnDate(claim, startDate, endDate)

        processedClaims.add(claim.PublicID)

        var reportEntry = new DailyClaimTransactionReport(claim, transaction, isNewClaim)
        reportEntries.add(reportEntry)
      }
    }

    gw.api.system.CCLoggerCategory.APPLICATION.info(
      "Generated report with ${reportEntries.size()} transaction entries from ${processedClaims.size()} unique claims"
    )

    return reportEntries
  }

  /**
   * Builds a query to find transactions created or updated within a date range.
   * Includes all transaction types: Payment, Reserve, Recovery, RecoveryReserve
   */
  private static function buildTransactionQuery(startDate : Date, endDate : Date) : Query<Transaction> {
    var query = Query.make(Transaction)

    // Create OR condition for CreateTime or UpdateTime
    var createTimeRestriction = query.or(\ orRestriction -> {
      // Transactions created on the target date
      orRestriction.compare(Transaction#CreateTime, Relop.GreaterThanOrEquals, startDate)
      orRestriction.compare(Transaction#CreateTime, Relop.LessThan, endDate)
    })

    var updateTimeRestriction = query.or(\ orRestriction -> {
      // Transactions updated on the target date (but not created on the same date)
      orRestriction.compare(Transaction#UpdateTime, Relop.GreaterThanOrEquals, startDate)
      orRestriction.compare(Transaction#UpdateTime, Relop.LessThan, endDate)
      orRestriction.compare(Transaction#UpdateTime, Relop.GreaterThan, Transaction#CreateTime)
    })

    query.or(\ orRestriction -> {
      orRestriction.and(createTimeRestriction)
      orRestriction.and(updateTimeRestriction)
    })

    // Exclude voided and pending transactions if desired (optional - can be configured)
    // query.compare(Transaction#Status, Relop.NotEquals, TransactionStatus.TC_VOIDED)

    // Order by claim number and transaction create time
    query.join(Transaction#Claim)

    return query
  }

  /**
   * Checks if a claim was created within the specified date range.
   */
  private static function isClaimCreatedOnDate(claim : Claim, startDate : Date, endDate : Date) : boolean {
    if (claim.CreateTime == null) {
      return false
    }
    return claim.CreateTime >= startDate and claim.CreateTime < endDate
  }

  /**
   * Gets a summary of the report for logging or display purposes.
   * @param reportEntries The report entries
   * @return Summary string
   */
  static function getReportSummary(reportEntries : List<DailyClaimTransactionReport>) : String {
    if (reportEntries.Empty) {
      return "No transactions found for the specified date."
    }

    var uniqueClaims = reportEntries.map(\ entry -> entry.ClaimNumber).toSet()
    var newClaims = reportEntries.where(\ entry -> entry.IsNewClaim).map(\ entry -> entry.ClaimNumber).toSet()
    var totalAmount = reportEntries
      .where(\ entry -> entry.Amount != null)
      .map(\ entry -> entry.Amount.Amount)
      .sum()

    var summary = new StringBuilder()
    summary.append("Daily Claim Transaction Report Summary\n")
    summary.append("=" * 50 + "\n")
    summary.append("Total Transactions: ${reportEntries.size()}\n")
    summary.append("Unique Claims: ${uniqueClaims.size()}\n")
    summary.append("New Claims Created: ${newClaims.size()}\n")
    summary.append("Existing Claims Updated: ${uniqueClaims.size() - newClaims.size()}\n")
    summary.append("Total Transaction Amount: ${totalAmount}\n")
    summary.append("=" * 50)

    return summary.toString()
  }
}
