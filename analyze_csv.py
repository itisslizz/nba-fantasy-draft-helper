#!/usr/bin/env python3
"""
Quick analysis of the NBA auction values CSV data.
"""

import csv

def analyze_csv(file_path):
    """Analyze the CSV data and provide summary statistics."""
    
    with open(file_path, 'r', encoding='utf-8') as file:
        reader = csv.DictReader(file)
        data = list(reader)
    
    print(f"Total records: {len(data)}")
    print(f"Columns: {list(data[0].keys())}")
    
    # Count players with positive auction values
    positive_values = [row for row in data if float(row['Valued_At'] or 0) > 0]
    print(f"\nPlayers with positive auction values: {len(positive_values)}")
    
    # Show top 10 most valuable players
    print("\nTop 10 most valuable players:")
    top_players = sorted(data, key=lambda x: float(x['Valued_At'] or 0), reverse=True)[:10]
    
    for i, player in enumerate(top_players, 1):
        print(f"{i:2d}. {player['Player']:25} ({player['Team']}) - ${player['Valued_At']}")
    
    # Show some statistics
    values = [float(row['Valued_At'] or 0) for row in data]
    min_val = min(values)
    max_val = max(values)
    avg_val = sum(values) / len(values)
    
    print(f"\nValue statistics:")
    print(f"  Minimum value: ${min_val}")
    print(f"  Maximum value: ${max_val}")
    print(f"  Average value: ${avg_val:.2f}")
    
    # Teams represented
    teams = set(row['Team'] for row in data if row['Team'])
    print(f"\nTeams represented: {len(teams)}")
    print(f"Teams: {sorted(teams)}")

if __name__ == "__main__":
    analyze_csv('nba_auction_values.csv')