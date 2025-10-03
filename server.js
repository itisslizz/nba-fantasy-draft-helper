const express = require('express');
const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');

const app = express();
const PORT = 3000;

// Serve static files from public directory
app.use(express.static('public'));

// In-memory storage for CSV data
let playersData = [];

// Load CSV data on server start
function loadCSVData() {
    playersData = [];
    fs.createReadStream('nba_auction_values.csv')
        .pipe(csv())
        .on('data', (row) => {
            // Convert numeric fields
            row.Rank = parseInt(row.Rank) || 0;
            row.GP = parseInt(row.GP) || 0;
            row.MPG = parseFloat(row.MPG) || 0;
            row.Total = parseFloat(row.Total) || 0;
            row.Valued_At = parseFloat(row.Valued_At) || 0;
            row.Yahoo_AVG = parseFloat(row.Yahoo_AVG) || 0;
            row.ESPN_AVG = parseFloat(row.ESPN_AVG) || 0;
            row.Blend_AVG = parseFloat(row.Blend_AVG) || 0;
            
            // Calculate difference for filtering
            row.ESPN_Diff = row.Valued_At - row.ESPN_AVG;
            row.Yahoo_Diff = row.Valued_At - row.Yahoo_AVG;
            
            playersData.push(row);
        })
        .on('end', () => {
            console.log(`Loaded ${playersData.length} players from CSV`);
        });
}

// API endpoint to get all players
app.get('/api/players', (req, res) => {
    const { 
        team, 
        position, 
        minValue, 
        maxValue, 
        sortBy = 'Rank', 
        sortOrder = 'asc',
        search 
    } = req.query;
    
    let filteredData = [...playersData];
    
    // Apply filters
    if (team && team !== 'all') {
        filteredData = filteredData.filter(player => player.Team === team);
    }
    
    if (position && position !== 'all') {
        filteredData = filteredData.filter(player => 
            player.Position.includes(position)
        );
    }
    
    if (minValue) {
        filteredData = filteredData.filter(player => 
            player.Valued_At >= parseFloat(minValue)
        );
    }
    
    if (maxValue) {
        filteredData = filteredData.filter(player => 
            player.Valued_At <= parseFloat(maxValue)
        );
    }
    
    if (search) {
        const searchLower = search.toLowerCase();
        filteredData = filteredData.filter(player =>
            player.Player.toLowerCase().includes(searchLower)
        );
    }
    
    // Sort data
    filteredData.sort((a, b) => {
        let aVal = a[sortBy];
        let bVal = b[sortBy];
        
        // Handle numeric vs string sorting
        if (typeof aVal === 'number' && typeof bVal === 'number') {
            return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
        } else {
            aVal = String(aVal).toLowerCase();
            bVal = String(bVal).toLowerCase();
            if (sortOrder === 'asc') {
                return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
            } else {
                return aVal > bVal ? -1 : aVal < bVal ? 1 : 0;
            }
        }
    });
    
    res.json(filteredData);
});

// API endpoint to get unique teams
app.get('/api/teams', (req, res) => {
    const teams = [...new Set(playersData.map(player => player.Team))].sort();
    res.json(teams);
});

// API endpoint to get unique positions
app.get('/api/positions', (req, res) => {
    const allPositions = playersData.flatMap(player => 
        player.Position.split(',').map(pos => pos.trim())
    );
    const uniquePositions = [...new Set(allPositions)].sort();
    res.json(uniquePositions);
});

// Serve the main HTML page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start the server
app.listen(PORT, () => {
    console.log(`NBA Fantasy Draft Helper running at http://localhost:${PORT}`);
    loadCSVData();
});

// Reload CSV data endpoint (for development)
app.post('/api/reload', (req, res) => {
    loadCSVData();
    res.json({ message: 'Data reloaded successfully' });
});