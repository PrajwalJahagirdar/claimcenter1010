# Daily Claim Transaction Report Batch Process

## Overview

The Daily Claim Transaction Report batch process generates a comprehensive CSV report of all claim transactions that were created or updated on a daily basis. This report helps business users track transaction activity across claims, including both new claims and updates to existing claims.

## Business Use Case

**Scenario**: A business needs to track all claim transaction activities on a daily basis.

**Example**:
- 6 existing claims in the system
- 5 new claims created today
- User adds or updates transactions on all 11 claims
- **Result**: The batch generates a report listing all 11 claims with their respective transactions that were added/updated for that day

## Features

- **Automatic Daily Execution**: Runs daily to capture previous day's transactions
- **Comprehensive Coverage**: Includes all transaction types (Payments, Reserves, Recoveries, Recovery Reserves)
- **New vs. Existing Claims**: Identifies which claims were newly created vs. existing claims
- **CSV Export**: Exports data to CSV format for easy analysis in Excel or other tools
- **Email Distribution**: Optional email distribution to business stakeholders
- **Automatic Archiving**: Cleans up old reports to manage disk space
- **Detailed Logging**: Comprehensive logging for monitoring and troubleshooting

## Architecture

### Components

1. **DailyClaimTransactionReportBatch.gs** (`gw.processes`)
   - Main batch process class
   - Extends `BatchProcessBase`
   - Orchestrates report generation and export

2. **DailyTransactionReportGenerator.gs** (`gw.api.transaction`)
   - Utility class for querying and collecting transaction data
   - Handles date-based filtering
   - Generates report summary statistics

3. **DailyClaimTransactionReport.gs** (`gw.api.datamodel`)
   - Data model class representing a single report entry
   - Contains claim and transaction details
   - Provides CSV formatting methods

4. **TransactionReportExporter.gs** (`gw.util`)
   - Handles CSV file creation and export
   - Manages file system operations
   - Supports email distribution (extensible)

## Report Contents

The generated CSV report includes the following columns:

### Claim Information
- **Claim Number**: Unique claim identifier
- **Claim Public ID**: Public identifier for API access
- **Claim State**: Current claim status (Draft, Active, Closed, etc.)
- **Loss Date**: Date of the loss event
- **Claim Create Date**: When the claim was created
- **Insured Name**: Name of the insured party
- **Is New Claim**: Yes/No flag indicating if claim was created on report date

### Transaction Information
- **Transaction Public ID**: Unique transaction identifier
- **Transaction Type**: Type code (Payment, Reserve, Recovery, etc.)
- **Transaction Subtype**: Display name of transaction subtype
- **Amount**: Transaction amount value
- **Currency**: Currency code (USD, EUR, etc.)
- **Status**: Transaction status (Approved, Submitted, etc.)
- **Booking Date**: Date transaction was booked
- **Create Time**: When transaction was created
- **Update Time**: When transaction was last updated
- **Create User**: User who created the transaction
- **Update User**: User who last updated the transaction
- **Cost Type**: Cost type classification
- **Cost Category**: Cost category classification
- **Exposure Number**: Associated exposure number
- **Check Number**: Check number (for payment transactions)
- **Comments**: Transaction comments

## Installation & Setup

### Step 1: Verify Files

Ensure all files are present in the correct locations:

```
modules/configuration/gsrc/
├── gw/
│   ├── api/
│   │   ├── datamodel/
│   │   │   └── DailyClaimTransactionReport.gs
│   │   └── transaction/
│   │       └── DailyTransactionReportGenerator.gs
│   ├── processes/
│   │   └── DailyClaimTransactionReportBatch.gs
│   └── util/
│       └── TransactionReportExporter.gs
```

### Step 2: Configure Batch Process Type (Optional)

If you want to create a dedicated batch process type:

1. Add a new `BatchProcessType` in the Admin UI or configuration files
2. Update `DailyClaimTransactionReportBatch.gs` constructor to use the new type

For now, the batch uses `BatchProcessType.TC_REPORTING`.

### Step 3: Build the Application

```bash
cd /home/user/claimcenter1010
./gradlew build
```

### Step 4: Deploy to Server

Deploy the compiled application to your ClaimCenter server following your standard deployment process.

## Usage

### Running Manually via Gosu Scratchpad

You can test the batch process manually using the Gosu Scratchpad in ClaimCenter Admin:

```gosu
uses gw.processes.DailyClaimTransactionReportBatch
uses java.util.Date

// Create and configure the batch process
var batch = new DailyClaimTransactionReportBatch()

// Optional: Set custom report date (defaults to yesterday)
batch.setReportDate(Date.Yesterday)

// Optional: Set custom output directory
// batch.setOutputDirectory("/path/to/custom/directory")

// Optional: Configure email recipients
// batch.setEmailRecipients({"user1@company.com", "user2@company.com"})

// Execute the batch
batch.doWork()

print("Batch execution completed")
```

### Running via Command Line (Manual Execution)

```bash
# Run the batch process using ClaimCenter batch utilities
# (Exact command depends on your ClaimCenter setup)
```

### Scheduling for Daily Execution

#### Option 1: Using ClaimCenter Scheduled Jobs

1. Log in to ClaimCenter Admin
2. Navigate to **Administration > Scheduled Jobs**
3. Create a new Scheduled Job:
   - **Name**: Daily Claim Transaction Report
   - **Batch Process**: DailyClaimTransactionReportBatch
   - **Schedule**: Daily at 1:00 AM (or preferred time)
   - **Time Zone**: Server time zone
   - **Enabled**: Yes

#### Option 2: Using External Scheduler (cron, Task Scheduler, etc.)

Create a cron job or scheduled task to trigger the batch:

```bash
# Example cron entry (runs daily at 1:00 AM)
0 1 * * * /path/to/claimcenter/bin/run-batch.sh DailyClaimTransactionReportBatch
```

## Configuration Options

### Report Date

By default, the batch generates a report for yesterday. You can customize this:

```gosu
batch.setReportDate(Date.Today.addDays(-7)) // Report for 7 days ago
```

### Output Directory

Default output directory: `reports/daily-transactions/`

To customize:

```gosu
batch.setOutputDirectory("/custom/path/reports")
```

### Email Distribution

To enable email distribution:

```gosu
batch.setEmailRecipients({
  "claims.manager@company.com",
  "finance.team@company.com",
  "audit.team@company.com"
})
```

**Note**: Email integration requires additional configuration in ClaimCenter's email system.

### Report Archiving

By default, reports older than 90 days are automatically deleted. To customize:

```gosu
// Keep reports for 180 days
batch.setDaysToKeepReports(180)

// Disable archiving
batch.setArchiveOldReports(false)
```

## Output

### CSV File Format

**File Name**: `DailyClaimTransactions_YYYYMMDD.csv`

**Example**: `DailyClaimTransactions_20231215.csv`

**Location**: `reports/daily-transactions/` (or custom directory)

### Sample Report Output

```csv
Claim Number,Claim Public ID,Claim State,Loss Date,Claim Create Date,Insured Name,Is New Claim,Transaction Public ID,Transaction Type,Transaction Subtype,Amount,Currency,Status,Booking Date,Create Time,Update Time,Create User,Update User,Cost Type,Cost Category,Exposure Number,Check Number,Comments
000123456,cc:abc123,active,12/01/2023,12/02/2023,John Doe,Yes,cc:txn001,payment,Payment,5000.00,usd,approved,12/15/2023,12/15/2023 10:30:00,12/15/2023 10:30:00,Claims Adjuster,Claims Adjuster,claimcost,indemnity,1,CHK00123,Initial payment
000123457,cc:abc124,active,11/20/2023,11/21/2023,Jane Smith,No,cc:txn002,reserve,Reserve Increase,10000.00,usd,approved,12/15/2023,12/15/2023 14:20:00,12/15/2023 14:20:00,Claims Manager,Claims Manager,claimcost,ao_other,1,,Reserve adjustment
```

## Logging

The batch process logs to ClaimCenter's standard logging system under the `BATCH_PROCESS` category.

**Log Prefix**: `[DailyClaimTransactionReport]`

**Log Levels**:
- **INFO**: Normal execution flow, summary statistics
- **WARN**: Non-critical issues (e.g., failed to delete old file)
- **ERROR**: Critical errors that prevent report generation

**Example Log Output**:

```
[INFO] [DailyClaimTransactionReport] Starting Daily Claim Transaction Report for date: 2023-12-15
[INFO] [DailyClaimTransactionReport] Found 127 transactions for date 2023-12-15
[INFO] [DailyClaimTransactionReport] Generated report with 127 transaction entries from 45 unique claims
[INFO] [DailyClaimTransactionReport] Daily Claim Transaction Report Summary
[INFO] [DailyClaimTransactionReport] ==================================================
[INFO] [DailyClaimTransactionReport] Total Transactions: 127
[INFO] [DailyClaimTransactionReport] Unique Claims: 45
[INFO] [DailyClaimTransactionReport] New Claims Created: 8
[INFO] [DailyClaimTransactionReport] Existing Claims Updated: 37
[INFO] [DailyClaimTransactionReport] Total Transaction Amount: 2456789.50
[INFO] [DailyClaimTransactionReport] ==================================================
[INFO] [DailyClaimTransactionReport] Report exported to: reports/daily-transactions/DailyClaimTransactions_20231215.csv
[INFO] [DailyClaimTransactionReport] Daily Claim Transaction Report completed successfully in 12 seconds
```

## Troubleshooting

### Issue: No transactions found in report

**Possible Causes**:
- No transactions were created/updated on the report date
- Database query filters are too restrictive
- Transactions are in draft or voided status

**Solution**:
- Verify transactions exist for the date range
- Check transaction statuses in the database
- Review query logic in `DailyTransactionReportGenerator.gs`

### Issue: Report file not created

**Possible Causes**:
- Insufficient file system permissions
- Invalid output directory path
- Disk space full

**Solution**:
- Check ClaimCenter server has write permissions to output directory
- Verify output directory path exists and is writable
- Check available disk space

### Issue: Email not sent

**Possible Causes**:
- Email integration not configured
- Invalid recipient email addresses
- Email server connection issues

**Solution**:
- Verify ClaimCenter email configuration
- Check email recipient addresses are valid
- Review email server logs
- Implement full email integration in `TransactionReportExporter.exportAndEmail()`

## Performance Considerations

### Expected Performance

- **Small Dataset** (<1,000 transactions/day): <10 seconds
- **Medium Dataset** (1,000-10,000 transactions/day): 10-60 seconds
- **Large Dataset** (>10,000 transactions/day): 1-5 minutes

### Optimization Tips

1. **Run during off-peak hours**: Schedule for 1-3 AM when system load is low
2. **Database indexing**: Ensure indexes exist on:
   - `Transaction.CreateTime`
   - `Transaction.UpdateTime`
   - `Transaction.Claim` (foreign key)
3. **Archive old data**: Keep report files for limited time (default 90 days)
4. **Monitor memory**: Large datasets may require JVM heap tuning

## Future Enhancements

Potential improvements for future versions:

1. **Email Integration**: Full integration with ClaimCenter email system
2. **Dashboard Integration**: Add report viewer in ClaimCenter UI
3. **Custom Filters**: Allow filtering by claim type, transaction type, amount ranges
4. **Excel Export**: Generate Excel files with formatting and charts
5. **Multi-format Support**: PDF, JSON, XML export options
6. **Incremental Processing**: Process transactions in batches for very large datasets
7. **Real-time Notifications**: Alert on specific transaction patterns or thresholds
8. **Data Warehouse Integration**: Push data to external analytics systems

## Support & Maintenance

### Contact Information

For issues, questions, or enhancement requests related to this batch process:

- **Development Team**: [Your Team Contact]
- **System Administrator**: [Admin Contact]
- **Business Owner**: [Business Contact]

### Version History

- **v1.0.0** (2023-12-17): Initial implementation
  - Daily report generation
  - CSV export
  - Transaction query by create/update date
  - New claim identification
  - Automatic archiving

## Technical Details

### Dependencies

- **Guidewire ClaimCenter**: 10.1.0+
- **Java Version**: 11+
- **Gosu Version**: 1.14+

### Database Tables Accessed

- `cc_claim`: Claim master data
- `cc_transaction`: Transaction records (Payment, Reserve, Recovery, RecoveryReserve)
- `cc_exposure`: Exposure information
- `cc_contact`: Insured contact information

### Database Queries

The batch executes optimized queries with:
- Date range filtering on `CreateTime` and `UpdateTime`
- Joins to related entities (Claim, Exposure)
- Efficient pagination for large result sets

### Thread Safety

The batch process is designed to be thread-safe and can be run concurrently with other batch processes. However, running multiple instances of this batch simultaneously for the same date is not recommended.

## License

This batch process is part of the ClaimCenter customization and follows your organization's software licensing agreements.

---

**Last Updated**: December 17, 2023
**Author**: Development Team
**Version**: 1.0.0
