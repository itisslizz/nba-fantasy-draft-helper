import pandas as pd
import re
from difflib import SequenceMatcher

def normalize_player_name(name):
    """Normalize player names for matching by removing extra spaces and special characters"""
    # Remove extra whitespace
    name = re.sub(r'\s+', ' ', name).strip()
    
    # Handle special characters and diacritics
    import unicodedata
    # Remove diacritics (like ü -> u, ñ -> n)
    name = unicodedata.normalize('NFD', name)
    name = ''.join(char for char in name if unicodedata.category(char) != 'Mn')
    
    # Handle specific name variations
    name_mappings = {
        'Alperen Sengun': 'Alperen Sengün',
        'Jimmy Butler III': 'Jimmy Butler',
        'Jimmit Butler': 'Jimmy Butler',  # in case there's a typo
        'Nicolas Claxton': 'Nic Claxton',
        'Dereck Lively II': 'Dereck Lively',
        'VJ Edgecombe': 'V.J. Edgecombe',
        'Dylan Harper': 'Dylan Harper',
        'PJ Washington': 'P.J. Washington',
        'CJ McCollum': 'C.J. McCollum',
        'TJ McConnell': 'T.J. McConnell',
        'AJ Green': 'A.J. Green',
        'RJ Barrett': 'R.J. Barrett',
        'OG Anunoby': 'O.G. Anunoby',
    }
    
    # Apply name mappings
    for variation, standard in name_mappings.items():
        if name.lower() == variation.lower():
            name = standard
            break
    
    # Remove common suffixes that might cause mismatches
    suffixes_to_remove = [' III', ' II', ' Jr.', ' Jr', ' Sr.', ' Sr']
    for suffix in suffixes_to_remove:
        if name.endswith(suffix):
            name = name[:-len(suffix)].strip()
    
    # Convert to title case for consistency
    return name.title()

def find_best_match(target_name, candidate_names, threshold=0.85):
    """Find the best fuzzy match for a player name"""
    best_match = None
    best_ratio = 0
    
    for candidate in candidate_names:
        ratio = SequenceMatcher(None, target_name.lower(), candidate.lower()).ratio()
        if ratio > best_ratio and ratio >= threshold:
            best_ratio = ratio
            best_match = candidate
    
    return best_match, best_ratio

def combine_datasets():
    """Combine NBA auction values with ESPN salary cap data"""
    
    print("Loading auction values dataset...")
    # Load auction values CSV
    auction_df = pd.read_csv('nba_auction_values.csv')
    
    print(f"Loaded {len(auction_df)} players from auction values")
    
    print("Loading ESPN salary cap dataset...")
    # Load ESPN salary cap CSV
    espn_df = pd.read_csv('espn_salary_cap_players.csv')
    
    print(f"Loaded {len(espn_df)} players from ESPN salary cap")
    
    # Normalize player names in both datasets for better matching
    auction_df['Player_Normalized'] = auction_df['Player'].apply(normalize_player_name)
    espn_df['Player_Normalized'] = espn_df['Player'].apply(normalize_player_name)
    
    print("Combining datasets...")
    
    # Start with auction values data and select required columns
    combined_data = []
    
    for _, auction_player in auction_df.iterrows():
        # Extract required fields from auction values
        player_data = {
            'Rank': auction_player['Rank'],
            'Player': auction_player['Player'],
            'Position': auction_player['Position'],
            'Team': auction_player['Team'],
            'GP': auction_player['GP'],
            'MPG': auction_player['MPG'],
            'Valued_At': auction_player['Valued_At'],
            'ESPN_AVG': auction_player['ESPN_AVG']
        }
        
        # Look for matching player in ESPN salary cap data
        normalized_name = auction_player['Player_Normalized']
        matching_espn = espn_df[espn_df['Player_Normalized'] == normalized_name]
        
        if not matching_espn.empty:
            # Player found in ESPN data, use their salary
            player_data['Salary'] = matching_espn.iloc[0]['Salary']
            print(f"  ✓ Matched: {auction_player['Player']} -> Salary: ${matching_espn.iloc[0]['Salary']}")
        else:
            # Try fuzzy matching as fallback
            best_match, match_ratio = find_best_match(
                normalized_name, 
                espn_df['Player_Normalized'].tolist()
            )
            
            if best_match:
                matching_espn = espn_df[espn_df['Player_Normalized'] == best_match]
                player_data['Salary'] = matching_espn.iloc[0]['Salary']
                print(f"  ~ Fuzzy matched: {auction_player['Player']} -> {matching_espn.iloc[0]['Player']} -> Salary: ${matching_espn.iloc[0]['Salary']} (confidence: {match_ratio:.2f})")
            else:
                # Player not found, use default salary of 0
                player_data['Salary'] = 0
                print(f"  ○ Not found: {auction_player['Player']} -> Salary: $0")
        
        # Calculate salary difference (Valued_At - Salary)
        player_data['Salary_Diff'] = player_data['Valued_At'] - player_data['Salary']
        
        combined_data.append(player_data)
    
    # Create DataFrame from combined data
    combined_df = pd.DataFrame(combined_data)
    
    # Save to CSV
    output_file = 'combined_nba_data.csv'
    combined_df.to_csv(output_file, index=False)
    
    print(f"\nCombined dataset created successfully!")
    print(f"Output file: {output_file}")
    print(f"Total players: {len(combined_df)}")
    
    # Show summary statistics
    players_with_salary = len(combined_df[combined_df['Salary'] > 0])
    players_without_salary = len(combined_df[combined_df['Salary'] == 0])
    
    print(f"Players with ESPN salary data: {players_with_salary}")
    print(f"Players without salary data (default $0): {players_without_salary}")
    
    # Show sample of the combined data
    print(f"\nSample of combined data:")
    print(combined_df.head(10).to_string(index=False))
    
    return combined_df

if __name__ == "__main__":
    combined_df = combine_datasets()