class NBADraftHelper {
    constructor() {
        this.players = [];
        this.filteredPlayers = [];
        this.currentSort = { field: 'Rank', order: 'asc' };
        this.takenPlayers = new Set(); // Track taken players by name
        this.showTaken = true; // Show taken players by default
        this.currentDataset = 'auction'; // Default dataset
        
        this.initializeElements();
        this.attachEventListeners();
        this.loadData();
    }

    initializeElements() {
        this.searchInput = document.getElementById('searchInput');
        this.datasetFilter = document.getElementById('datasetFilter');
        this.teamFilter = document.getElementById('teamFilter');
        this.positionFilter = document.getElementById('positionFilter');
        this.minValueInput = document.getElementById('minValue');
        this.maxValueInput = document.getElementById('maxValue');
        this.clearFiltersBtn = document.getElementById('clearFilters');
        this.playersTable = document.getElementById('playersTable');
        this.playersTableBody = document.getElementById('playersTableBody');
        this.loading = document.getElementById('loading');
        this.playerCount = document.getElementById('playerCount');
        this.avgValue = document.getElementById('avgValue');
        this.totalValue = document.getElementById('totalValue');
        this.takenCount = document.getElementById('takenCount');
        this.showTakenBtn = document.getElementById('showTaken');
        this.clearTakenBtn = document.getElementById('clearTaken');
    }

    attachEventListeners() {
        // Search functionality
        this.searchInput.addEventListener('input', () => this.filterData());
        
        // Dataset selection
        this.datasetFilter.addEventListener('change', () => this.changeDataset());
        
        // Filter dropdowns
        this.teamFilter.addEventListener('change', () => this.filterData());
        this.positionFilter.addEventListener('change', () => this.filterData());
        
        // Value range inputs
        this.minValueInput.addEventListener('input', () => this.filterData());
        this.maxValueInput.addEventListener('input', () => this.filterData());
        
        // Clear filters
        this.clearFiltersBtn.addEventListener('click', () => this.clearFilters());
        
        // Table sorting
        this.playersTable.addEventListener('click', (e) => {
            if (e.target.closest('.sortable')) {
                const th = e.target.closest('.sortable');
                const field = th.dataset.sort;
                this.sortData(field);
            }
        });
        
        // Double-click to mark as taken
        this.playersTableBody.addEventListener('dblclick', (e) => {
            const row = e.target.closest('tr');
            if (row) {
                const playerNameElement = row.querySelector('.player-name');
                if (playerNameElement) {
                    // Extract just the player name, removing any "TAKEN" badge text
                    let playerName = playerNameElement.textContent;
                    // Remove the "TAKEN" badge text if it exists (it could be at the end)
                    playerName = playerName.replace(/\s*TAKEN\s*$/, '').trim();
                    console.log(`Double-clicked player: "${playerName}"`);
                    this.togglePlayerTaken(playerName);
                }
            }
        });
        
        // Show/hide taken players
        this.showTakenBtn.addEventListener('click', () => this.toggleShowTaken());
        
        // Clear all taken players
        this.clearTakenBtn.addEventListener('click', () => this.clearAllTaken());
    }

    async changeDataset() {
        this.currentDataset = this.datasetFilter.value;
        console.log(`Switching to dataset: ${this.currentDataset}`);
        
        // Clear taken players when switching datasets
        this.takenPlayers.clear();
        this.saveTakenPlayers();
        
        await this.loadData();
        this.updateTableHeaders();
    }
    
    updateTableHeaders() {
        const thead = this.playersTable.querySelector('thead tr');
        
        if (this.currentDataset === 'salary_cap') {
            thead.innerHTML = `
                <th data-sort="Rank" class="sortable">Rank <span class="sort-arrow"></span></th>
                <th data-sort="Player" class="sortable">Player <span class="sort-arrow"></span></th>
                <th data-sort="Position" class="sortable">Pos <span class="sort-arrow"></span></th>
                <th data-sort="Team" class="sortable">Team <span class="sort-arrow"></span></th>
                <th data-sort="Salary" class="sortable">Salary <span class="sort-arrow"></span></th>
                <th data-sort="GP" class="sortable">GP <span class="sort-arrow"></span></th>
                <th data-sort="MIN" class="sortable">MIN <span class="sort-arrow"></span></th>
                <th data-sort="FG_PCT" class="sortable">FG% <span class="sort-arrow"></span></th>
                <th data-sort="FT_PCT" class="sortable">FT% <span class="sort-arrow"></span></th>
                <th data-sort="TPM" class="sortable">3PM <span class="sort-arrow"></span></th>
                <th data-sort="REB" class="sortable">REB <span class="sort-arrow"></span></th>
                <th data-sort="AST" class="sortable">AST <span class="sort-arrow"></span></th>
                <th data-sort="STL" class="sortable">STL <span class="sort-arrow"></span></th>
                <th data-sort="BLK" class="sortable">BLK <span class="sort-arrow"></span></th>
                <th data-sort="PTS" class="sortable">PTS <span class="sort-arrow"></span></th>
            `;
        } else if (this.currentDataset === 'combined') {
            thead.innerHTML = `
                <th data-sort="Rank" class="sortable">Rank <span class="sort-arrow"></span></th>
                <th data-sort="Player" class="sortable">Player <span class="sort-arrow"></span></th>
                <th data-sort="Position" class="sortable">Pos <span class="sort-arrow"></span></th>
                <th data-sort="Team" class="sortable">Team <span class="sort-arrow"></span></th>
                <th data-sort="GP" class="sortable">GP <span class="sort-arrow"></span></th>
                <th data-sort="MPG" class="sortable">MPG <span class="sort-arrow"></span></th>
                <th data-sort="Valued_At" class="sortable">Valued At <span class="sort-arrow"></span></th>
                <th data-sort="ESPN_AVG" class="sortable">ESPN AVG <span class="sort-arrow"></span></th>
                <th data-sort="Salary" class="sortable">Salary <span class="sort-arrow"></span></th>
                <th data-sort="Salary_Diff" class="sortable">Salary Diff <span class="sort-arrow"></span></th>
            `;
        } else if (this.currentDataset === 'projections') {
            thead.innerHTML = `
                <th data-sort="Rank" class="sortable">Rank <span class="sort-arrow"></span></th>
                <th data-sort="Player" class="sortable">Player <span class="sort-arrow"></span></th>
                <th data-sort="Position" class="sortable">Pos <span class="sort-arrow"></span></th>
                <th data-sort="Team" class="sortable">Team <span class="sort-arrow"></span></th>
                <th data-sort="GP" class="sortable">GP <span class="sort-arrow"></span></th>
                <th data-sort="MPG" class="sortable">MPG <span class="sort-arrow"></span></th>
                <th data-sort="FG_PCT" class="sortable">FG% <span class="sort-arrow"></span></th>
                <th data-sort="FT_PCT" class="sortable">FT% <span class="sort-arrow"></span></th>
                <th data-sort="TPM" class="sortable">3PM <span class="sort-arrow"></span></th>
                <th data-sort="PTS" class="sortable">PTS <span class="sort-arrow"></span></th>
                <th data-sort="TREB" class="sortable">REB <span class="sort-arrow"></span></th>
                <th data-sort="AST" class="sortable">AST <span class="sort-arrow"></span></th>
                <th data-sort="STL" class="sortable">STL <span class="sort-arrow"></span></th>
                <th data-sort="BLK" class="sortable">BLK <span class="sort-arrow"></span></th>
                <th data-sort="TO" class="sortable">TO <span class="sort-arrow"></span></th>
                <th data-sort="TOTAL" class="sortable">Total <span class="sort-arrow"></span></th>
            `;
        } else {
            thead.innerHTML = `
                <th data-sort="Rank" class="sortable">Rank <span class="sort-arrow"></span></th>
                <th data-sort="Player" class="sortable">Player <span class="sort-arrow"></span></th>
                <th data-sort="Position" class="sortable">Pos <span class="sort-arrow"></span></th>
                <th data-sort="Team" class="sortable">Team <span class="sort-arrow"></span></th>
                <th data-sort="GP" class="sortable">GP <span class="sort-arrow"></span></th>
                <th data-sort="MPG" class="sortable">MPG <span class="sort-arrow"></span></th>
                <th data-sort="Valued_At" class="sortable">Valued At <span class="sort-arrow"></span></th>
                <th data-sort="Yahoo_AVG" class="sortable">Yahoo AVG <span class="sort-arrow"></span></th>
                <th data-sort="ESPN_AVG" class="sortable">ESPN AVG <span class="sort-arrow"></span></th>
                <th data-sort="ESPN_Diff" class="sortable">ESPN Diff <span class="sort-arrow"></span></th>
                <th data-sort="Blend_AVG" class="sortable">Blend AVG <span class="sort-arrow"></span></th>
            `;
        }
    }

    async loadData() {
        try {
            this.showLoading(true);
            
            // Load taken players from localStorage
            this.loadTakenPlayers();
            
            // Load players data
            const playersResponse = await fetch(`/api/players?dataset=${this.currentDataset}`);
            this.players = await playersResponse.json();
            this.filteredPlayers = [...this.players];
            
            // Load teams for filter
            const teamsResponse = await fetch(`/api/teams?dataset=${this.currentDataset}`);
            const teams = await teamsResponse.json();
            this.populateTeamFilter(teams);
            
            // Load positions for filter
            const positionsResponse = await fetch(`/api/positions?dataset=${this.currentDataset}`);
            const positions = await positionsResponse.json();
            this.populatePositionFilter(positions);
            
            this.renderTable();
            this.updateStats();
            this.showLoading(false);
            
        } catch (error) {
            console.error('Error loading data:', error);
            this.showLoading(false);
        }
    }

    populateTeamFilter(teams) {
        teams.forEach(team => {
            const option = document.createElement('option');
            option.value = team;
            option.textContent = team;
            this.teamFilter.appendChild(option);
        });
    }

    populatePositionFilter(positions) {
        positions.forEach(position => {
            const option = document.createElement('option');
            option.value = position;
            option.textContent = position;
            this.positionFilter.appendChild(option);
        });
    }

    async filterData() {
        const searchTerm = this.searchInput.value.toLowerCase();
        const selectedTeam = this.teamFilter.value;
        const selectedPosition = this.positionFilter.value;
        const minValue = parseFloat(this.minValueInput.value) || null;
        const maxValue = parseFloat(this.maxValueInput.value) || null;

        // Build query parameters
        const params = new URLSearchParams();
        if (searchTerm) params.append('search', searchTerm);
        if (selectedTeam !== 'all') params.append('team', selectedTeam);
        if (selectedPosition !== 'all') params.append('position', selectedPosition);
        if (minValue !== null) params.append('minValue', minValue);
        if (maxValue !== null) params.append('maxValue', maxValue);
        params.append('sortBy', this.currentSort.field);
        params.append('sortOrder', this.currentSort.order);

        // Add dataset parameter
        params.append('dataset', this.currentDataset);

        try {
            const response = await fetch(`/api/players?${params}`);
            this.filteredPlayers = await response.json();
            
            // Filter out taken players if showTaken is false
            if (!this.showTaken) {
                this.filteredPlayers = this.filteredPlayers.filter(player => 
                    !this.takenPlayers.has(player.Player)
                );
            }
            
            this.renderTable();
            this.updateStats();
        } catch (error) {
            console.error('Error filtering data:', error);
        }
    }

    sortData(field) {
        if (this.currentSort.field === field) {
            this.currentSort.order = this.currentSort.order === 'asc' ? 'desc' : 'asc';
        } else {
            this.currentSort.field = field;
            this.currentSort.order = 'asc';
        }

        this.updateSortArrows();
        this.filterData(); // Re-filter with new sort
    }

    updateSortArrows() {
        // Reset all arrows
        document.querySelectorAll('.sort-arrow').forEach(arrow => {
            arrow.className = 'sort-arrow';
        });

        // Set active arrow
        const activeHeader = document.querySelector(`[data-sort="${this.currentSort.field}"] .sort-arrow`);
        if (activeHeader) {
            activeHeader.className = `sort-arrow ${this.currentSort.order}`;
        }
    }

    renderTable() {
        this.playersTableBody.innerHTML = '';

        this.filteredPlayers.forEach(player => {
            const row = document.createElement('tr');
            const isTaken = this.takenPlayers.has(player.Player);
            
            if (isTaken) {
                row.classList.add('taken');
            }
            
            const takenBadge = isTaken ? '<span class="taken-badge">TAKEN</span>' : '';

            if (this.currentDataset === 'salary_cap') {
                // Render salary cap dataset
                row.innerHTML = `
                    <td>${player.Rank}</td>
                    <td class="player-name">${player.Player}${takenBadge}</td>
                    <td><span class="position">${player.Position}</span></td>
                    <td class="team">${player.Team}</td>
                    <td class="value">$${player.Salary}</td>
                    <td>${player.GP || '-'}</td>
                    <td>${player.MIN || '-'}</td>
                    <td>${player.FG_PCT || '-'}</td>
                    <td>${player.FT_PCT || '-'}</td>
                    <td>${player.TPM || '-'}</td>
                    <td>${player.REB || '-'}</td>
                    <td>${player.AST || '-'}</td>
                    <td>${player.STL || '-'}</td>
                    <td>${player.BLK || '-'}</td>
                    <td>${player.PTS || '-'}</td>
                `;
            } else if (this.currentDataset === 'combined') {
                // Render combined dataset
                const salaryDiff = player.Salary_Diff || 0;
                const salaryDiffClass = salaryDiff > 0 ? 'positive-diff' : salaryDiff < 0 ? 'negative-diff' : '';
                const salaryDiffText = salaryDiff > 0 ? `+$${salaryDiff.toFixed(1)}` : `$${salaryDiff.toFixed(1)}`;
                
                row.innerHTML = `
                    <td>${player.Rank}</td>
                    <td class="player-name">${player.Player}${takenBadge}</td>
                    <td><span class="position">${player.Position}</span></td>
                    <td class="team">${player.Team}</td>
                    <td>${player.GP}</td>
                    <td>${player.MPG.toFixed(1)}</td>
                    <td class="value">$${player.Valued_At.toFixed(1)}</td>
                    <td class="value">$${player.ESPN_AVG.toFixed(1)}</td>
                    <td class="value">$${player.Salary}</td>
                    <td class="${salaryDiffClass}">${salaryDiffText}</td>
                `;
            } else if (this.currentDataset === 'projections') {
                // Render projections dataset
                row.innerHTML = `
                    <td>${player.Rank}</td>
                    <td class="player-name">${player.Player}${takenBadge}</td>
                    <td><span class="position">${player.Position}</span></td>
                    <td class="team">${player.Team}</td>
                    <td>${player.GP}</td>
                    <td>${player.MPG}</td>
                    <td>${player.FG_PCT}</td>
                    <td>${player.FT_PCT}</td>
                    <td>${player.TPM}</td>
                    <td>${player.PTS}</td>
                    <td>${player.TREB}</td>
                    <td>${player.AST}</td>
                    <td>${player.STL}</td>
                    <td>${player.BLK}</td>
                    <td>${player.TO}</td>
                    <td class="value">${player.TOTAL}</td>
                `;
            } else {
                // Render auction values dataset
                const espnDiff = player.ESPN_Diff;
                const espnDiffClass = espnDiff > 0 ? 'positive-diff' : espnDiff < 0 ? 'negative-diff' : '';
                const espnDiffText = espnDiff > 0 ? `+$${espnDiff.toFixed(1)}` : `$${espnDiff.toFixed(1)}`;
                
                row.innerHTML = `
                    <td>${player.Rank}</td>
                    <td class="player-name">${player.Player}${takenBadge}</td>
                    <td><span class="position">${player.Position}</span></td>
                    <td class="team">${player.Team}</td>
                    <td>${player.GP}</td>
                    <td>${player.MPG.toFixed(1)}</td>
                    <td class="value">$${player.Valued_At.toFixed(1)}</td>
                    <td class="value">$${player.Yahoo_AVG.toFixed(1)}</td>
                    <td class="value">$${player.ESPN_AVG.toFixed(1)}</td>
                    <td class="${espnDiffClass}">${espnDiffText}</td>
                    <td class="value">$${player.Blend_AVG.toFixed(1)}</td>
                `;
            }

            this.playersTableBody.appendChild(row);
        });
    }

    updateStats() {
        const count = this.filteredPlayers.length;
        const totalVal = this.filteredPlayers.reduce((sum, player) => sum + player.Valued_At, 0);
        const avgVal = count > 0 ? totalVal / count : 0;
        const takenCount = this.takenPlayers.size;

        this.playerCount.textContent = count;
        this.totalValue.textContent = `$${totalVal.toFixed(2)}`;
        this.avgValue.textContent = `$${avgVal.toFixed(2)}`;
        this.takenCount.textContent = takenCount;
    }

    clearFilters() {
        this.searchInput.value = '';
        this.teamFilter.value = 'all';
        this.positionFilter.value = 'all';
        this.minValueInput.value = '';
        this.maxValueInput.value = '';
        this.filterData();
    }

    showLoading(show) {
        if (show) {
            this.loading.classList.add('show');
            this.playersTable.style.display = 'none';
        } else {
            this.loading.classList.remove('show');
            this.playersTable.style.display = 'table';
        }
    }
    
    togglePlayerTaken(playerName) {
        console.log(`Toggle taken for: "${playerName}"`);
        console.log(`Currently taken:`, [...this.takenPlayers]);
        
        if (this.takenPlayers.has(playerName)) {
            this.takenPlayers.delete(playerName);
            console.log(`Removed ${playerName} from taken list`);
        } else {
            this.takenPlayers.add(playerName);
            console.log(`Added ${playerName} to taken list`);
        }
        
        console.log(`After toggle:`, [...this.takenPlayers]);
        this.filterData(); // Re-filter to update display properly
        this.saveTakenPlayers();
    }
    
    toggleShowTaken() {
        this.showTaken = !this.showTaken;
        this.showTakenBtn.textContent = this.showTaken ? 'Hide Taken' : 'Show Taken';
        this.showTakenBtn.classList.toggle('active', !this.showTaken);
        this.filterData();
    }
    
    clearAllTaken() {
        if (this.takenPlayers.size === 0) {
            alert('No players are currently marked as taken.');
            return;
        }
        
        if (confirm(`Are you sure you want to clear all ${this.takenPlayers.size} taken players?`)) {
            this.takenPlayers.clear();
            this.filterData(); // Re-filter to update display
            this.saveTakenPlayers();
            console.log('All taken players cleared');
        }
    }
    
    saveTakenPlayers() {
        // Save to localStorage for persistence
        localStorage.setItem('nba-taken-players', JSON.stringify([...this.takenPlayers]));
    }
    
    loadTakenPlayers() {
        // Load from localStorage
        const saved = localStorage.getItem('nba-taken-players');
        if (saved) {
            this.takenPlayers = new Set(JSON.parse(saved));
        }
    }
}

// Initialize the application when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new NBADraftHelper();
});

// Add some utility functions for draft assistance
function highlightPlayer(playerName) {
    const rows = document.querySelectorAll('#playersTableBody tr');
    rows.forEach(row => {
        const nameCell = row.querySelector('.player-name');
        if (nameCell && nameCell.textContent.toLowerCase().includes(playerName.toLowerCase())) {
            row.style.backgroundColor = '#fff3cd';
            row.style.border = '2px solid #ffc107';
        }
    });
}

function clearHighlights() {
    const rows = document.querySelectorAll('#playersTableBody tr');
    rows.forEach(row => {
        row.style.backgroundColor = '';
        row.style.border = '';
    });
}

// Add keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + F to focus search
    if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        document.getElementById('searchInput').focus();
    }
    
    // Escape to clear search
    if (e.key === 'Escape') {
        document.getElementById('searchInput').value = '';
        document.getElementById('searchInput').dispatchEvent(new Event('input'));
    }
});