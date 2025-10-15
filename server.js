const express = require('express');
const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');

const app = express();
const PORT = 3000;

// Serve static files from public directory
app.use(express.static('public'));

// In-memory storage for CSV data
let datasets = {
    auction: [],
    salary_cap: [],
    combined: [],
    projections: []
};

// Load auction values data
function loadAuctionData() {
    datasets.auction = [];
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
            
            datasets.auction.push(row);
        })
        .on('end', () => {
            console.log(`Loaded ${datasets.auction.length} auction players from CSV`);
        });
}

// Load ESPN salary cap data
function loadSalaryCapData() {
    datasets.salary_cap = [];
    fs.createReadStream('espn_salary_cap_players.csv')
        .pipe(csv())
        .on('data', (row) => {
            // Convert numeric fields
            row.Rank = parseInt(row.Rank) || 0;
            row.Salary = parseInt(row.Salary) || 0;
            row.GP = parseInt(row.GP) || 0;
            row.MIN = parseFloat(row.MIN) || 0;
            row.FG_PCT = parseFloat(row.FG_PCT) || 0;
            row.FT_PCT = parseFloat(row.FT_PCT) || 0;
            row.TPM = parseFloat(row.TPM) || 0;
            row.REB = parseFloat(row.REB) || 0;
            row.AST = parseFloat(row.AST) || 0;
            row.A_TO = parseFloat(row.A_TO) || 0;
            row.STL = parseFloat(row.STL) || 0;
            row.BLK = parseFloat(row.BLK) || 0;
            row.TO = parseFloat(row.TO) || 0;
            row.PTS = parseFloat(row.PTS) || 0;
            
            datasets.salary_cap.push(row);
        })
        .on('end', () => {
            console.log(`Loaded ${datasets.salary_cap.length} salary cap players from CSV`);
        });
}

// Load combined data
function loadCombinedData() {
    datasets.combined = [];
    fs.createReadStream('combined_nba_data.csv')
        .pipe(csv())
        .on('data', (row) => {
            // Convert numeric fields
            row.Rank = parseInt(row.Rank) || 0;
            row.GP = parseInt(row.GP) || 0;
            row.MPG = parseFloat(row.MPG) || 0;
            row.Valued_At = parseFloat(row.Valued_At) || 0;
            row.ESPN_AVG = parseFloat(row.ESPN_AVG) || 0;
            row.Salary = parseInt(row.Salary) || 0;
            row.Salary_Diff = parseFloat(row.Salary_Diff) || 0;
            
            datasets.combined.push(row);
        })
        .on('end', () => {
            console.log(`Loaded ${datasets.combined.length} combined players from CSV`);
        });
}

// Load projections data
function loadProjectionsData() {
    datasets.projections = [];
    fs.createReadStream('projections_data.csv')
        .pipe(csv())
        .on('data', (row) => {
            // Convert numeric fields
            row.Rank = parseInt(row.Rank) || 0;
            row.ADP = parseFloat(row.ADP) || 0;
            row.GP = parseInt(row.GP) || 0;
            row.MPG = parseFloat(row.MPG) || 0;
            row.FG_PCT = parseFloat(row.FG_PCT) || 0;
            row.FT_PCT = parseFloat(row.FT_PCT) || 0;
            row.TPM = parseFloat(row.TPM) || 0;
            row.PTS = parseFloat(row.PTS) || 0;
            row.TREB = parseFloat(row.TREB) || 0;
            row.AST = parseFloat(row.AST) || 0;
            row.STL = parseFloat(row.STL) || 0;
            row.BLK = parseFloat(row.BLK) || 0;
            row.TO = parseFloat(row.TO) || 0;
            row.TOTAL = parseFloat(row.TOTAL) || 0;
            
            datasets.projections.push(row);
        })
        .on('end', () => {
            console.log(`Loaded ${datasets.projections.length} projections players from CSV`);
        });
}

// Load all CSV data on server start
function loadCSVData() {
    loadAuctionData();
    loadSalaryCapData();
    loadCombinedData();
    loadProjectionsData();
}

// API endpoint to get all players
app.get('/api/players', (req, res) => {
    const { 
        dataset = 'auction',
        team, 
        position, 
        minValue, 
        maxValue, 
        sortBy = 'Rank', 
        sortOrder = 'asc',
        search 
    } = req.query;
    
    // Get the appropriate dataset
    const playersData = datasets[dataset] || datasets.auction;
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
        let valueField = 'Valued_At';
        if (dataset === 'salary_cap') valueField = 'Salary';
        else if (dataset === 'combined') valueField = 'Valued_At';
        else if (dataset === 'projections') valueField = 'TOTAL';
        
        filteredData = filteredData.filter(player => 
            player[valueField] >= parseFloat(minValue)
        );
    }
    
    if (maxValue) {
        let valueField = 'Valued_At';
        if (dataset === 'salary_cap') valueField = 'Salary';
        else if (dataset === 'combined') valueField = 'Valued_At';
        else if (dataset === 'projections') valueField = 'TOTAL';
        filteredData = filteredData.filter(player => 
            player[valueField] <= parseFloat(maxValue)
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
    const { dataset = 'auction' } = req.query;
    const playersData = datasets[dataset] || datasets.auction;
    const teams = [...new Set(playersData.map(player => player.Team))].sort();
    res.json(teams);
});

// API endpoint to get unique positions
app.get('/api/positions', (req, res) => {
    const { dataset = 'auction' } = req.query;
    const playersData = datasets[dataset] || datasets.auction;
    const allPositions = playersData.flatMap(player => 
        player.Position.split(',').map(pos => pos.trim())
    );
    const uniquePositions = [...new Set(allPositions)].sort();
    res.json(uniquePositions);
});

// API endpoint to get available datasets
app.get('/api/datasets', (req, res) => {
    const datasetInfo = {
        auction: {
            name: 'Auction Values',
            count: datasets.auction.length,
            description: 'Player auction values and projections'
        },
        salary_cap: {
            name: 'ESPN Salary Cap',
            count: datasets.salary_cap.length,
            description: 'ESPN salary cap draft list with projections'
        },
        combined: {
            name: 'Combined Dataset',
            count: datasets.combined.length,
            description: 'Merged auction values and ESPN salary data with analysis'
        },
        projections: {
            name: 'Season Projections',
            count: datasets.projections.length,
            description: 'Fantasy basketball rest-of-season projections and rankings'
        }
    };
    res.json(datasetInfo);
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