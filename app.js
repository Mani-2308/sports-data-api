const express = require('express')
const path = require('path')

const {open} = require('sqlite')
const sqlite3 = require('sqlite3')

const app = express()
app.use(express.json())

const dbPath = path.join(__dirname, 'cricketMatchDetails.db')
let db = null

const intializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })

    app.listen(3000, () => {
      console.log('Server Running at: http://localhost:3000')
    })
  } catch (e) {
    console.log(`DB Error: ${e.message}`)
    process.exit(1)
  }
}

intializeDBAndServer()

// List of All Players

app.get('/players/', async (request, response) => {
  const getPlayersQuery = `SELECT * FROM player_details`

  const playerList = await db.all(getPlayersQuery)

  const result = playerList.map(eachPlayer => ({
    playerId: eachPlayer.player_id,
    playerName: eachPlayer.player_name,
  }))

  response.send(result)
})

// Returns a Specific Player Based on Player ID

app.get('/players/:playerId', async (request, response) => {
  const {playerId} = request.params

  const getPlayerQuery = `
    SELECT
      * 
    FROM
      player_details
    WHERE
      player_id = ${playerId}`

  const playerDetails = await db.get(getPlayerQuery)

  const result = {
    playerId: playerDetails.player_id,
    playerName: playerDetails.player_name,
  }

  response.send(result)
})

// Update the Player Details Based On Player ID

app.put('/players/:playerId', async (request, response) => {
  const {playerId} = request.params
  const playerDetails = request.body

  const {playerName} = playerDetails

  const updatePlayerDetailsQuery = `
    UPDATE
      player_details
    SET
      player_name = '${playerName}'
    WHERE
      player_id = ${playerId}`

  await db.run(updatePlayerDetailsQuery)
  response.send('Player Details Updated')
})

// Returns Match Details Of a Specific Match

app.get('/matches/:matchId', async (request, response) => {
  const {matchId} = request.params

  const getMatchDetailsQuery = `
    SELECT
      * 
    FROM 
      match_details
    WHERE
      match_id = ${matchId}`

  const matchDetails = await db.get(getMatchDetailsQuery)

  const result = {
    matchId: matchDetails.match_id,
    match: matchDetails.match,
    year: matchDetails.year,
  }

  response.send(result)
})

// Returns a List of Matches of a Player

app.get('/players/:playerId/matches', async (request, response) => {
  const {playerId} = request.params

  const getMatchesListQuery = `
    SELECT 
      M.match_id AS matchId,
      M.match,
      M.year
    FROM
      match_details AS M INNER JOIN player_match_score AS P ON M.match_id = P.match_id
    WHERE
      P.player_id = ${playerId}`

  const matchesList = await db.all(getMatchesListQuery)
  response.send(matchesList)
})

// Returns a List of player of a Specific Match

app.get('/matches/:matchId/players', async (request, response) => {
  const {matchId} = request.params

  const specificMatchPlayersQuery = `
    SELECT 
      P.player_id,
      P.player_name
    FROM 
      player_details AS P INNER JOIN player_match_score AS PS ON P.player_id = PS.player_id
    WHERE
      PS.match_id = ${matchId}`

  const playerMatchDetails = await db.all(specificMatchPlayersQuery)

  const result = playerMatchDetails.map(matchDetails => ({
    playerId: matchDetails.player_id,
    playerName: matchDetails.player_name,
  }))

  response.send(result)
})

// Statitcs of a Specific Player

app.get('/players/:playerId/playerScores', async (request, response) => {
  const {playerId} = request.params

  const getStatsOfPlayerQuery = `
    SELECT 
      P.player_id AS playerId,
      P.player_name AS playerName,
      SUM(score) AS totalScore,
      SUM(fours) AS totalFours,
      SUM(sixes) AS totalSixes
    FROM
      player_details AS P INNER JOIN player_match_score AS PS ON P.player_id = PS.player_id
    WHERE
      P.player_id = ${playerId}`

  const playerScore = await db.get(getStatsOfPlayerQuery)

  response.send(playerScore)
})

module.exports = app
