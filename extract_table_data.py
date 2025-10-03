#!/usr/bin/env python3
"""
Extract NBA Fantasy Basketball Auction Values data from HTML table and convert to CSV.
"""

import re
import csv
from bs4 import BeautifulSoup

def clean_text(text):
    """Clean and normalize text data."""
    if not text:
        return ""
    # Remove extra whitespace and newlines
    text = re.sub(r'\s+', ' ', text.strip())
    # Remove dollar signs from monetary values for easier processing
    text = text.replace('$', '')
    return text

def extract_player_name(cell):
    """Extract player name from cell, removing any HTML tags and status icons."""
    # Find the anchor tag with the player name
    link = cell.find('a')
    if link:
        name = link.get_text().strip()
        return name
    return clean_text(cell.get_text())

def extract_table_data(html_file_path):
    """Extract data from the HTML table."""
    
    with open(html_file_path, 'r', encoding='utf-8') as file:
        content = file.read()
    
    soup = BeautifulSoup(content, 'html.parser')
    
    # Find the main data table
    # Look for table rows that contain player data
    all_rows = soup.find_all('tr')
    
    data_rows = []
    headers = ['Rank', 'Player', 'Position', 'Team', 'GP', 'MPG', 'Total', 'Valued_At', 'Yahoo_AVG', 'ESPN_AVG', 'Blend_AVG']
    
    for row in all_rows:
        cells = row.find_all(['td', 'th'])
        if len(cells) >= 11:  # We expect 11 columns based on the headers
            # Skip header rows that contain "PLAYER" text
            row_text = row.get_text()
            if 'PLAYER' in row_text and 'POS' in row_text:
                continue
                
            # Extract data from each cell
            row_data = []
            for i, cell in enumerate(cells[:11]):  # Take first 11 cells
                if i == 1:  # Player name column
                    text = extract_player_name(cell)
                else:
                    text = clean_text(cell.get_text())
                
                # Skip rows with empty or invalid rank
                if i == 0 and (not text or not text.isdigit()):
                    break
                    
                row_data.append(text)
            
            # Only add rows with complete data
            if len(row_data) == 11 and row_data[0].isdigit():
                data_rows.append(row_data)
    
    return headers, data_rows

def save_to_csv(headers, data_rows, output_file):
    """Save the extracted data to a CSV file."""
    with open(output_file, 'w', newline='', encoding='utf-8') as csvfile:
        writer = csv.writer(csvfile)
        writer.writerow(headers)
        writer.writerows(data_rows)

def main():
    html_file = r'c:\Projects\Various\nba-fantasy\res\auction_values.htm'
    output_file = r'c:\Projects\Various\nba-fantasy\nba_auction_values.csv'
    
    print("Extracting data from HTML table...")
    headers, data_rows = extract_table_data(html_file)
    
    print(f"Found {len(data_rows)} player records")
    
    if data_rows:
        print("Sample of first 5 records:")
        for i, row in enumerate(data_rows[:5]):
            print(f"  {i+1}: {row}")
    
    print(f"\nSaving data to {output_file}...")
    save_to_csv(headers, data_rows, output_file)
    print("CSV file created successfully!")

if __name__ == "__main__":
    main()