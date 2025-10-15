#!/usr/bin/env python3

from bs4 import BeautifulSoup
import csv
import re

def clean_text(text):
    """Clean and normalize text data"""
    if not text:
        return ""
    # Remove extra whitespace and newlines
    cleaned = re.sub(r'\s+', ' ', text.strip())
    return cleaned

def extract_player_name(cell):
    """Extract player name from complex cell with links and tooltips"""
    # Find the link with player name
    link = cell.find('a')
    if link:
        return clean_text(link.get_text())
    return ""

def extract_numeric_value(cell):
    """Extract numeric value from cell, handling spans and complex formatting"""
    # Look for span with numeric data
    spans = cell.find_all('span')
    for span in spans:
        # Skip hidden inputs and small formatting spans
        if span.get('class') and any(cls in ['float-end', 'small'] for cls in span.get('class')):
            continue
        text = clean_text(span.get_text())
        if text and text.replace('.', '').replace('-', '').isdigit():
            return text
    
    # Fallback to cell text
    text = clean_text(cell.get_text())
    # Extract first number found
    numbers = re.findall(r'-?\d+\.?\d*', text)
    if numbers:
        return numbers[0]
    return ""

def extract_projections_data():
    # Read the local HTML file
    try:
        with open('res/projections/projections.htm', 'r', encoding='utf-8') as file:
            html_content = file.read()
    except FileNotFoundError:
        print("Error: projections.htm file not found in res/projections/ folder")
        return
    except Exception as e:
        print(f"Error reading file: {e}")
        return

    print("Parsing projections HTML...")
    soup = BeautifulSoup(html_content, 'html.parser')
    
    # Find the main data table
    table = soup.find('table', {'id': 'ContentPlaceHolder1_GridView1'})
    if not table:
        print("Error: Could not find the projections data table")
        return
    
    # Find all data rows (skip header)
    rows = table.find_all('tr')[1:]  # Skip header row
    
    print(f"Found {len(rows)} player rows")
    
    # Prepare CSV data
    csv_data = []
    headers = [
        'Rank', 'ADP', 'Player', 'Position', 'Team', 'GP', 'MPG',
        'FG_PCT', 'FT_PCT', 'TPM', 'PTS', 'TREB', 'AST', 'STL', 'BLK', 'TO', 'TOTAL'
    ]
    
    for i, row in enumerate(rows, 1):
        try:
            cells = row.find_all('td')
            
            if len(cells) < 17:  # Expected number of columns
                print(f"Row {i}: Skipping row with {len(cells)} cells (expected 17)")
                continue
            
            # Extract data from each column
            rank = clean_text(cells[0].get_text())
            adp = clean_text(cells[1].get_text())
            player = extract_player_name(cells[2])
            position = clean_text(cells[3].get_text())
            team = clean_text(cells[4].get_text())
            gp = clean_text(cells[5].get_text())
            mpg = clean_text(cells[6].get_text())
            
            # Extract numeric stats with special handling for percentages
            fg_pct = extract_numeric_value(cells[7])
            ft_pct = extract_numeric_value(cells[8])
            tpm = extract_numeric_value(cells[9])
            pts = extract_numeric_value(cells[10])
            treb = extract_numeric_value(cells[11])
            ast = extract_numeric_value(cells[12])
            stl = extract_numeric_value(cells[13])
            blk = extract_numeric_value(cells[14])
            to = extract_numeric_value(cells[15])
            total = extract_numeric_value(cells[16])
            
            # Skip empty rows
            if not player or not rank:
                continue
            
            player_data = {
                'Rank': rank,
                'ADP': adp,
                'Player': player,
                'Position': position,
                'Team': team,
                'GP': gp,
                'MPG': mpg,
                'FG_PCT': fg_pct,
                'FT_PCT': ft_pct,
                'TPM': tpm,
                'PTS': pts,
                'TREB': treb,
                'AST': ast,
                'STL': stl,
                'BLK': blk,
                'TO': to,
                'TOTAL': total
            }
            
            csv_data.append(player_data)
            
            # Print first few players for verification
            if i <= 5:
                print(f"  ✓ {rank}. {player} ({position}, {team}) - Total: {total}")
                
        except Exception as e:
            print(f"Error processing row {i}: {e}")
            continue
    
    if not csv_data:
        print("No valid data found!")
        return
    
    # Write to CSV
    output_file = 'projections_data.csv'
    try:
        with open(output_file, 'w', newline='', encoding='utf-8') as csvfile:
            writer = csv.DictWriter(csvfile, fieldnames=headers)
            writer.writeheader()
            writer.writerows(csv_data)
        
        print(f"\n✅ Projections data extracted successfully!")
        print(f"📄 Output file: {output_file}")
        print(f"📊 Total players: {len(csv_data)}")
        
        # Show sample of extracted data
        if csv_data:
            print(f"\nSample of extracted data:")
            print(f"{'Rank':<4} {'Player':<20} {'Pos':<5} {'Team':<4} {'GP':<3} {'MPG':<5} {'Total':<6}")
            print("-" * 65)
            for player in csv_data[:10]:
                print(f"{player['Rank']:<4} {player['Player']:<20} {player['Position']:<5} {player['Team']:<4} {player['GP']:<3} {player['MPG']:<5} {player['TOTAL']:<6}")
                
    except Exception as e:
        print(f"Error writing CSV file: {e}")

if __name__ == "__main__":
    extract_projections_data()