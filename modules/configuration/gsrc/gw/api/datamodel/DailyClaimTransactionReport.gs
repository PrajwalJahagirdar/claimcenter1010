package gw.api.datamodel

uses gw.api.financials.CurrencyAmount
uses java.util.Date

/**
 * Data model class to hold daily claim transaction report information.
 * This class captures claim and transaction details for reporting purposes.
 */
class DailyClaimTransactionReport {

  // Claim Information
  var _claimNumber : String as ClaimNumber
  var _claimPublicID : String as ClaimPublicID
  var _claimState : String as ClaimState
  var _lossDate : Date as LossDate
  var _claimCreateDate : Date as ClaimCreateDate
  var _insuredName : String as InsuredName

  // Transaction Information
  var _transactionPublicID : String as TransactionPublicID
  var _transactionType : String as TransactionType
  var _transactionSubtype : String as TransactionSubtype
  var _amount : CurrencyAmount as Amount
  var _currency : String as Currency
  var _status : String as Status
  var _bookingDate : Date as BookingDate
  var _createTime : Date as CreateTime
  var _updateTime : Date as UpdateTime
  var _createUser : String as CreateUser
  var _updateUser : String as UpdateUser
  var _costType : String as CostType
  var _costCategory : String as CostCategory
  var _exposureNumber : String as ExposureNumber
  var _checkNumber : String as CheckNumber
  var _comments : String as Comments
  var _isNewClaim : boolean as IsNewClaim

  construct() {
  }

  /**
   * Constructor with claim and transaction
   * @param claim The claim entity
   * @param transaction The transaction entity
   * @param isNewClaim Flag indicating if this is a new claim created today
   */
  construct(claim : Claim, transaction : Transaction, isNewClaim : boolean) {
    // Claim details
    _claimNumber = claim.ClaimNumber
    _claimPublicID = claim.PublicID
    _claimState = claim.State.Code
    _lossDate = claim.LossDate
    _claimCreateDate = claim.CreateTime
    _insuredName = claim.Insured?.DisplayName
    _isNewClaim = isNewClaim

    // Transaction details
    _transactionPublicID = transaction.PublicID
    _transactionType = transaction.Subtype.Code
    _transactionSubtype = transaction.Subtype.DisplayName
    _amount = transaction.Amount
    _currency = transaction.Currency.Code
    _status = transaction.Status.Code
    _bookingDate = transaction.BookingDate
    _createTime = transaction.CreateTime
    _updateTime = transaction.UpdateTime
    _createUser = transaction.CreateUser?.DisplayName
    _updateUser = transaction.UpdateUser?.DisplayName
    _costType = transaction.CostType?.Code
    _costCategory = transaction.CostCategory?.Code
    _exposureNumber = transaction.Exposure?.ClaimOrder as String

    // Check number for payment transactions
    if (transaction typeis Payment) {
      _checkNumber = transaction.Check?.CheckNumber
    }

    // Comments
    _comments = transaction.Comments
  }

  /**
   * Returns a CSV header row for the report
   */
  static function getCSVHeader() : String {
    return "Claim Number,Claim Public ID,Claim State,Loss Date,Claim Create Date,Insured Name,Is New Claim," +
           "Transaction Public ID,Transaction Type,Transaction Subtype,Amount,Currency,Status," +
           "Booking Date,Create Time,Update Time,Create User,Update User," +
           "Cost Type,Cost Category,Exposure Number,Check Number,Comments"
  }

  /**
   * Converts this report entry to a CSV row
   */
  function toCSVRow() : String {
    return escapeCSV(ClaimNumber) + "," +
           escapeCSV(ClaimPublicID) + "," +
           escapeCSV(ClaimState) + "," +
           formatDate(LossDate) + "," +
           formatDate(ClaimCreateDate) + "," +
           escapeCSV(InsuredName) + "," +
           (IsNewClaim ? "Yes" : "No") + "," +
           escapeCSV(TransactionPublicID) + "," +
           escapeCSV(TransactionType) + "," +
           escapeCSV(TransactionSubtype) + "," +
           (Amount != null ? Amount.Amount.toString() : "") + "," +
           escapeCSV(Currency) + "," +
           escapeCSV(Status) + "," +
           formatDate(BookingDate) + "," +
           formatDateTime(CreateTime) + "," +
           formatDateTime(UpdateTime) + "," +
           escapeCSV(CreateUser) + "," +
           escapeCSV(UpdateUser) + "," +
           escapeCSV(CostType) + "," +
           escapeCSV(CostCategory) + "," +
           escapeCSV(ExposureNumber) + "," +
           escapeCSV(CheckNumber) + "," +
           escapeCSV(Comments)
  }

  /**
   * Escape CSV special characters
   */
  private static function escapeCSV(value : String) : String {
    if (value == null) {
      return ""
    }
    if (value.contains(",") or value.contains("\"") or value.contains("\n")) {
      return "\"" + value.replace("\"", "\"\"") + "\""
    }
    return value
  }

  /**
   * Format date to string
   */
  private static function formatDate(date : Date) : String {
    if (date == null) {
      return ""
    }
    return date.format("MM/dd/yyyy")
  }

  /**
   * Format datetime to string
   */
  private static function formatDateTime(date : Date) : String {
    if (date == null) {
      return ""
    }
    return date.format("MM/dd/yyyy HH:mm:ss")
  }
}
