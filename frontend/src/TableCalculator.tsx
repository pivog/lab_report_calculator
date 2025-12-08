import { useState } from 'react';
import {
    Box,
    Textarea,
    Table,
    Sheet,
    Alert,
    Card,
    Typography,
    Button,
} from '@mui/joy';
import Decimal from 'decimal.js';

// Configure Decimal.js for high precision
Decimal.set({ precision: 100 });

interface ProcessedRow {
    values: number[];
    mean: string;
    uncertainty: string;
}

interface ParsedData {
    values: number[];
    originalStrings: string[];
}

function countDecimalPlacesFromString(str: string): number {
    const trimmed = str.trim();

    // Handle scientific notation
    if (trimmed.includes('e') || trimmed.includes('E')) {
        const [base, exponent] = trimmed.toLowerCase().split('e');
        const exp = parseInt(exponent, 10);
        const baseDecimals = base.includes('.') ? base.split('.')[1].length : 0;
        return Math.max(0, baseDecimals - exp);
    }

    // Regular number
    if (!trimmed.includes('.')) {
        return 0;
    }

    return trimmed.split('.')[1].length;
}

function roundToSignificantFigures(value: Decimal, sigFigs: number): string {
    if (value.isZero()) {
        return '0';
    }

    // Get the order of magnitude
    const log = value.abs().log(10).floor().toNumber();
    
    // Calculate the number of decimal places needed
    const decimalPlaces = Math.max(0, sigFigs - 1 - log);
    
    // Round and format
    return value.toFixed(decimalPlaces);
}

function calculateMeanAndUncertainty(values: number[], originalStrings: string[]): { mean: string; uncertainty: string } {
    // Use Decimal.js for high-precision arithmetic
    const decimalValues = values.map(v => new Decimal(v));

    // Calculate mean with high precision
    const sum = decimalValues.reduce((acc, val) => acc.plus(val), new Decimal(0));
    const mean = sum.dividedBy(decimalValues.length);

    // Calculate range and uncertainty with high precision
    const max = Decimal.max(...decimalValues);
    const min = Decimal.min(...decimalValues);
    const range = max.minus(min);
    const uncertainty = range.dividedBy(2);

    // Round uncertainty to 1 significant figure
    const uncertaintyRounded = roundToSignificantFigures(uncertainty, 1);

    // Find minimum decimal places from original string representations
    const minDecimalPlaces = Math.min(...originalStrings.map(countDecimalPlacesFromString));

    // Round mean to minimum decimal places and preserve trailing zeros
    const meanRounded = mean.toFixed(minDecimalPlaces);

    return { mean: meanRounded, uncertainty: uncertaintyRounded };
}

function parseHTMLTable(html: string): ParsedData[] | null {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const table = doc.querySelector('table');

    if (!table) {
        return null;
    }

    const rows: ParsedData[] = [];
    const tableRows = table.querySelectorAll('tr');

    for (const tr of tableRows) {
        const cells = tr.querySelectorAll('td, th');
        const numRow: number[] = [];
        const strRow: string[] = [];

        for (const cell of cells) {
            const text = cell.textContent?.trim() || '';
            const num = parseFloat(text);

            if (isNaN(num) || text === '') {
                return null; // Invalid data
            }
            numRow.push(num);
            strRow.push(text);
        }

        if (numRow.length > 0) {
            rows.push({ values: numRow, originalStrings: strRow });
        }
    }

    return rows.length > 0 ? rows : null;
}

function parseTableData(text: string): ParsedData[] | null {
    const lines = text.trim().split('\n').filter(line => line.trim());
    const rows: ParsedData[] = [];

    for (const line of lines) {
        // Split by tabs or multiple spaces (common in pasted data)
        const cells = line.split(/\t+|\s{2,}/).filter(cell => cell.trim());
        const numRow: number[] = [];
        const strRow: string[] = [];

        for (const cell of cells) {
            const trimmed = cell.trim();
            const num = parseFloat(trimmed);

            if (isNaN(num) || trimmed === '') {
                return null; // Invalid data
            }
            numRow.push(num);
            strRow.push(trimmed);
        }

        if (numRow.length > 0) {
            rows.push({ values: numRow, originalStrings: strRow });
        }
    }

    return rows.length > 0 ? rows : null;
}

export default function TableCalculator() {
    const [inputText, setInputText] = useState('');
    const [processedData, setProcessedData] = useState<ProcessedRow[] | null>(null);
    const [hasError, setHasError] = useState(false);
    const [showInput, setShowInput] = useState(true);
    const [copySuccess, setCopySuccess] = useState(false);

    const handlePaste = (event: React.ClipboardEvent) => {
        event.preventDefault();

        // Try to get HTML first (from Google Docs tables)
        const htmlData = event.clipboardData.getData('text/html');
        const textData = event.clipboardData.getData('text');

        setInputText(textData);

        // Process the pasted data - try HTML first, then plain text
        let parsed: ParsedData[] | null = null;

        if (htmlData) {
            parsed = parseHTMLTable(htmlData);
        }

        if (parsed === null && textData) {
            parsed = parseTableData(textData);
        }

        if (parsed === null) {
            setHasError(true);
            setProcessedData(null);
            setShowInput(false);
        } else {
            setHasError(false);
            const processed = parsed.map(row => {
                const { mean, uncertainty } = calculateMeanAndUncertainty(row.values, row.originalStrings);
                return { values: row.values, mean, uncertainty };
            });
            setProcessedData(processed);
            setShowInput(false);
        }
    };

    const handleReset = () => {
        setInputText('');
        setProcessedData(null);
        setHasError(false);
        setShowInput(true);
        setCopySuccess(false);
    };

    const handleCopyToClipboard = async () => {
        if (!processedData) return;

        // Create header row (only mean and uncertainty)
        const headers = ['mean', 'uncertainty'];

        // Create data rows (only mean and uncertainty *values* without text)
        const rows = processedData.map((row) => [row.mean, row.uncertainty]);

        // Combine headers and rows
        const allRows = [headers, ...rows];

        // Convert to tab-separated format
        const tsvContent = allRows.map(row => row.join('\t')).join('\n');

        // Create HTML table for better formatting in Google Docs
        const htmlContent = `
<table style="border-collapse: collapse;">
<tbody>
${processedData.map(row => `
<tr style="height: 0px; line-height: 1;">
<td style="padding: 0; height: 0px; margin: 0;">${row.mean}</td>
<td style="padding: 0; height: 0px; margin: 0;">${row.uncertainty}</td>
</tr>
`).join('')}
</tbody>
</table>
`;

        try {
            // Write both HTML and plain text to clipboard
            await navigator.clipboard.write([
                new ClipboardItem({
                    'text/html': new Blob([htmlContent], { type: 'text/html' }),
                    'text/plain': new Blob([tsvContent], { type: 'text/plain' })
                })
            ]);
            setCopySuccess(true);
            setTimeout(() => setCopySuccess(false), 2000);
        } catch (err) {
            // Fallback to plain text if HTML copy fails
            try {
                await navigator.clipboard.writeText(tsvContent);
                setCopySuccess(true);
                setTimeout(() => setCopySuccess(false), 2000);
            } catch (fallbackErr) {
                console.error('Failed to copy:', fallbackErr);
            }
        }
    };

    const maxCols = processedData ? Math.max(...processedData.map(row => row.values.length)) : 0;

    return (
        <Box sx={{ width: '100%' }}>
            {showInput ? (
                <Box>
                    <Textarea
                        placeholder="Paste your table data here from Google Docs..."
                        minRows={10}
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        onPaste={handlePaste}
                        sx={{ mb: 2, fontSize: '1rem' }}
                    />

                    <Card variant="outlined" sx={{ p: 3 }}>
                        <Typography level="h4" sx={{ mb: 2 }}>
                            How to use:
                        </Typography>
                        <Typography level="body-md" sx={{ mb: 1 }}>
                            1. Select your data table in Google Docs
                        </Typography>
                        <Typography level="body-md" sx={{ mb: 1 }}>
                            2. Copy the selected cells (Ctrl+C or Cmd+C)
                        </Typography>
                        <Typography level="body-md" sx={{ mb: 2 }}>
                            3. Paste into the text area above
                        </Typography>
                        <Box sx={{ 
                            display: 'flex', 
                            justifyContent: 'center',
                            '& img': {
                                maxWidth: '100%',
                                height: 'auto',
                                borderRadius: '8px',
                                border: '1px solid',
                                borderColor: 'divider',
                            }
                        }}>
                            <img src="/table_tutorial.png" alt="How to copy table data" />
                        </Box>
                        <Typography level='body-md' sx={{ mb: 1 }}>
                            5. After copying the data, paste it into the cell which would otherwise be the average for trial 1(top left of the selected area in the picture under).
                        </Typography>
                        <Typography level='body-md' sx={{ mb: 1 }}>
                            6. (optional) Fix the margins by selecting the new values as in the picture below and dragging the blue triangle under a square square from 0.00 to 0.06.
                        </Typography>
                        <Box sx={{ 
                            display: 'flex', 
                            justifyContent: 'center',
                            '& img': {
                                maxWidth: '100%',
                                height: 'auto',
                                borderRadius: '8px',
                                border: '1px solid',
                                borderColor: 'divider',
                            }
                        }}>
                            <img src="/table_tutorial_2.png" alt="How to paste table data" />
                        </Box>
                        <Typography level='body-md' sx={{ mb: 1 }}>
                            7. Enjoy not having to spend ~30min putting the numbers into gdc and hoping you didn't mistype something.
                        </Typography>
                        <Typography level='body-md' sx={{ mb: 1 }}>
                            For bug reports and any other issues, contact your classmate Ivo at +387 63 546 976 by Whatsapp. May the F<sub>net</sub> be with you!
                        </Typography>
                    </Card>
                </Box>
            ) : (
                    <Box>
                        {hasError && (
                            <Alert color="danger" sx={{ mb: 2 }}>
                                Invalid input! Please ensure all cells contain valid numbers.
                            </Alert>
                        )}

                        {processedData && (
                            <Sheet
                                variant="outlined"
                                sx={{
                                    borderRadius: 'sm',
                                    overflow: 'auto',
                                    mb: 2,
                                }}
                            >
                                <Table
                                    borderAxis="both"
                                    sx={{
                                        '& thead th': { 
                                            bgcolor: 'background.level1',
                                            fontWeight: 'bold',
                                        },
                                    }}
                                >
                                    <thead>
                                        <tr>
                                            <th>Trial</th>
                                            {Array.from({ length: maxCols }, (_, i) => (
                                                <th key={`x${i + 1}`}>x{i + 1}</th>
                                            ))}
                                            <th style={{ backgroundColor: '#2e7d32', color: 'white' }}>mean</th>
                                            <th style={{ backgroundColor: '#2e7d32', color: 'white' }}>uncertainty</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {processedData.map((row, rowIndex) => (
                                            <tr key={rowIndex}>
                                                <td style={{ fontWeight: 'bold' }}>Trial {rowIndex + 1}</td>
                                                {row.values.map((value, colIndex) => (
                                                    <td key={colIndex}>{value}</td>
                                                ))}
                                                {/* Fill empty cells if this row has fewer values than maxCols */}
                                                {Array.from({ length: maxCols - row.values.length }, (_, i) => (
                                                    <td key={`empty-${i}`}></td>
                                                ))}
                                                <td style={{ backgroundColor: '#2e7d32', color: 'white', fontWeight: 'bold' }}>
                                                    {row.mean}
                                                </td>
                                                <td style={{ backgroundColor: '#2e7d32', color: 'white', fontWeight: 'bold' }}>
                                                    {row.uncertainty}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </Sheet>
                        )}

                        {hasError && processedData === null && (
                            <Sheet
                                variant="outlined"
                                sx={{
                                    borderRadius: 'sm',
                                    overflow: 'auto',
                                    mb: 2,
                                    border: '2px solid',
                                    borderColor: 'danger.500',
                                    bgcolor: 'danger.50',
                                }}
                            >
                                <Table
                                    borderAxis="both"
                                    sx={{
                                        '& td': { 
                                            color: 'danger.700',
                                        },
                                    }}
                                >
                                    <tbody>
                                        {inputText.split('\n').map((line, rowIndex) => {
                                            const cells = line.split(/\t+|\s{2,}/).filter(cell => cell.trim());
                                            return (
                                                <tr key={rowIndex}>
                                                    {cells.map((cell, colIndex) => (
                                                        <td key={colIndex}>{cell}</td>
                                                    ))}
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </Table>
                            </Sheet>
                        )}

                        <Box sx={{ mt: 2, display: 'flex', gap: 2, alignItems: 'center' }}>
                            <Button 
                                onClick={handleCopyToClipboard}
                                color="primary"
                                disabled={!processedData}
                            >
                                {copySuccess ? '✓ Copied!' : 'Copy for Google Docs'}
                            </Button>
                            <Button 
                                onClick={handleReset}
                                variant="outlined"
                            >
                                Reset
                            </Button>
                        </Box>
                    </Box>
                )}
        </Box>
    );
}
