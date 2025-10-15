#!/usr/bin/env python3
"""
ESPN Salary Cap Table Extractor
Extracts player salary cap data from ESPN HTML table and converts to CSV
"""

import re
from bs4 import BeautifulSoup
import csv

def clean_text(text):
    """Clean and normalize text data"""
    if not text:
        return ""
    return text.strip().replace('\n', ' ').replace('\r', ' ')

def extract_player_name(player_cell):
    """Extract player name from player column cell"""
    try:
        # Find the player name in the anchor tag
        name_link = player_cell.find('a', class_='AnchorLink link clr-link pointer')
        if name_link:
            # Clean extra whitespace and normalize spacing
            name = clean_text(name_link.get_text())
            # Remove extra spaces between words
            name = re.sub(r'\s+', ' ', name).strip()
            return name
    except Exception as e:
        print(f"Error extracting player name: {e}")
    return ""

def extract_team_position(player_cell):
    """Extract team and position from player column cell"""
    try:
        team_span = player_cell.find('span', class_='playerinfo__playerteam')
        pos_span = player_cell.find('span', class_='playerinfo__playerpos')
        
        team = clean_text(team_span.get_text()) if team_span else ""
        position = clean_text(pos_span.get_text()) if pos_span else ""
        
        return team, position
    except Exception as e:
        print(f"Error extracting team/position: {e}")
        return "", ""

def extract_salary(salary_cell):
    """Extract salary from salary input field"""
    try:
        salary_input = salary_cell.find('input', class_='form__control salary mt2')
        if salary_input and salary_input.get('value'):
            return salary_input.get('value')
    except Exception as e:
        print(f"Error extracting salary: {e}")
    return ""

def extract_stat_value(stat_cell):
    """Extract stat value from stat column cell"""
    try:
        stat_div = stat_cell.find('div', class_=lambda x: x and 'table--cell' in x and 'stat-' in x)
        if stat_div:
            return clean_text(stat_div.get_text())
    except Exception as e:
        print(f"Error extracting stat: {e}")
    return ""

def extract_espn_table_data(html_file, output_csv):
    """Extract data from ESPN HTML table and save to CSV"""
    
    print(f"Reading HTML file: {html_file}")
    
    try:
        with open(html_file, 'r', encoding='utf-8') as file:
            html_content = file.read()
    except FileNotFoundError:
        print(f"Error: File '{html_file}' not found.")
        return
    except Exception as e:
        print(f"Error reading file: {e}")
        return
    
    print("Parsing HTML content...")
    soup = BeautifulSoup(html_content, 'html.parser')
    
    # Find the table
    table = soup.find('table', class_='Table')
    if not table:
        print("Error: Could not find table with class 'Table'")
        return
    
    print("Found table, extracting data...")
    
    # Find tbody
    tbody = table.find('tbody', class_='Table__TBODY')
    if not tbody:
        print("Error: Could not find table body")
        return
    
    # Find all player rows
    rows = tbody.find_all('tr', class_='Table__TR')
    
    players_data = []
    
    for i, row in enumerate(rows):
        try:
            cells = row.find_all('td', class_='Table__TD')
            if len(cells) < 14:  # Should have 14 columns (salary + player + 12 stats)
                continue
            
            # Extract salary
            salary = extract_salary(cells[0])
            
            # Extract player info
            player_name = extract_player_name(cells[1])
            team, position = extract_team_position(cells[1])
            
            if not player_name:  # Skip rows without player names
                continue
            
            # Extract stats (cells 2-13)
            stats = []
            for j in range(2, 14):
                stat_value = extract_stat_value(cells[j])
                stats.append(stat_value)
            
            # Create player record
            player_record = {
                'Rank': i + 1,
                'Player': player_name,
                'Team': team,
                'Position': position,
                'Salary': salary,
                'GP': stats[0],
                'MIN': stats[1],
                'FG_PCT': stats[2],
                'FT_PCT': stats[3],
                'TPM': stats[4],  # 3PM
                'REB': stats[5],
                'AST': stats[6],
                'A_TO': stats[7],
                'STL': stats[8],
                'BLK': stats[9],
                'TO': stats[10],
                'PTS': stats[11]
            }
            
            players_data.append(player_record)
            
            if i % 50 == 0:
                print(f"Processed {i + 1} players...")
            
        except Exception as e:
            print(f"Error processing row {i}: {e}")
            continue
    
    if not players_data:
        print("No player data extracted!")
        return
    
    print(f"Extracted data for {len(players_data)} players")
    
    # Write to CSV
    print(f"Writing to CSV: {output_csv}")
    
    fieldnames = ['Rank', 'Player', 'Team', 'Position', 'Salary', 'GP', 'MIN', 'FG_PCT', 'FT_PCT', 'TPM', 'REB', 'AST', 'A_TO', 'STL', 'BLK', 'TO', 'PTS']
    
    with open(output_csv, 'w', newline='', encoding='utf-8') as csvfile:
        writer = csv.DictWriter(csvfile, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(players_data)
    
    print(f"Successfully created {output_csv}")
    print(f"Total players: {len(players_data)}")
    
    # Show first few players as preview
    print("\nPreview of extracted data:")
    print("=" * 80)
    for i, player in enumerate(players_data[:5]):
        print(f"{i+1}. {player['Player']} ({player['Team']}, {player['Position']}) - ${player['Salary']} - {player['PTS']} PTS")

if __name__ == "__main__":
    html_file = "res/espn/table.html"
    output_csv = "espn_salary_cap_players.csv"
    
    extract_espn_table_data(html_file, output_csv)