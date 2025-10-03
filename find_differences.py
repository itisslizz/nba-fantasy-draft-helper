#!/usr/bin/env python3
"""
Find players where Valued_At has the biggest positive difference to ESPN_AVG.
"""

import csv

def find_biggest_positive_differences(file_path):
    """Find players with biggest positive difference between Valued_At and ESPN_AVG."""
    
    with open(file_path, 'r', encoding='utf-8') as file:
        reader = csv.DictReader(file)
        data = list(reader)
    
    # Calculate differences for each player
    differences = []
    
    for row in data:
        try:
            valued_at = float(row['Valued_At'] or 0)
            espn_avg = float(row['ESPN_AVG'] or 0)
            difference = valued_at - espn_avg
            
            # Only include players with positive differences
            if difference > 0:
                differences.append({
                    'player': row['Player'],
                    'team': row['Team'],
                    'position': row['Position'],
                    'valued_at': valued_at,
                    'espn_avg': espn_avg,
                    'difference': difference,
                    'rank': row['Rank']
                })
        except (ValueError, TypeError):
            # Skip rows with invalid data
            continue
    
    # Sort by difference in descending order
    differences.sort(key=lambda x: x['difference'], reverse=True)
    
    print("Players with biggest positive difference (Valued_At - ESPN_AVG):")
    print("=" * 80)
    print(f"{'Rank':<4} {'Player':<25} {'Team':<4} {'Pos':<8} {'Valued_At':<10} {'ESPN_AVG':<10} {'Difference':<10}")
    print("-" * 80)
    
    for i, player in enumerate(differences[:20], 1):  # Show top 20
        print(f"{player['rank']:<4} {player['player']:<25} {player['team']:<4} {player['position']:<8} "
              f"${player['valued_at']:<9.1f} ${player['espn_avg']:<9.1f} ${player['difference']:<9.1f}")
    
    print(f"\nTotal players with positive differences: {len(differences)}")
    
    if differences:
        print(f"\nTop 20 biggest positive differences:")
        for i, player in enumerate(differences[:20], 1):
            print(f"{i:2d}. {player['player']:25} ({player['team']}) - "
                  f"Valued at ${player['valued_at']:5.1f} vs ESPN ${player['espn_avg']:5.1f} "
                  f"(+${player['difference']:5.1f})")

if __name__ == "__main__":
    find_biggest_positive_differences('nba_auction_values.csv')