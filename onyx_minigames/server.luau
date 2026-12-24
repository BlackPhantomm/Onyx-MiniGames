-- The server half: for scripts that want the server to know how a game ended
-- before it gives anything. Created by BlckPhantom
--
--   local id, why = call("onyx_minigames", "Start", source, "tension", { pins = 5 })
--   call("onyx_minigames", "Result", id)   -- "playing", "won" or "lost"
-- sdk/minigames.luau does the waiting for you.
--
-- The game itself runs on the player's PC, so a cheat can claim a win. What the
-- server can do, it does: only the player who was asked may answer, once, for a
-- game that is on, not sooner than anybody could win and not after the time is
-- up. Keep the reward on your own side behind your own checks too (distance,
-- items, cooldown).
local E = "onyx_minigames:"
local games = {}     -- id -> { source, name, state, startedAt, limit, min, endedAt }
local playing = {}   -- source -> id
local count = 0

local function note(source, text)
    print(`[onyx_minigames] player {source}: {text}`)
    -- Into Onyx's log when Onyx is on the server.
    pcall(call, "onyx", "Log", "minigames", text, { source = source })
end

local function finish(id, success)
    local game = games[id]
    if not game or game.state ~= "playing" then
        return
    end
    game.state = if success then "won" else "lost"
    game.endedAt = now()
    if playing[game.source] == id then
        playing[game.source] = nil
    end
end

provide("Start", function(source, name, options)
    if type(source) ~= "number" then
        return nil, "no_player"
    end
    local checked, why = Games.check(name, options)
    if not checked then
        return nil, why
    end
    if playing[source] then
        return nil, "playing"
    end
    count += 1
    local id = "s" .. count
    games[id] = { source = source, name = name, state = "playing", startedAt = now(), limit = checked.time / 1000 + 8, min = Games[name].min / 1000 }
    playing[source] = id
    net.emit(source, E .. "start", id, name, checked)
    return id
end)

provide("Result", function(id)
    local game = games[id]
    return game and game.state
end)

provide("IsPlaying", function(source)
    return playing[source] ~= nil
end)

-- Ends a player's game as lost. True when there was one.
provide("Stop", function(source)
    local id = playing[source]
    if not id then
        return false
    end
    finish(id, false)
    net.emit(source, E .. "stop", id)
    return true
end)

net.on(E .. "done", function(source, id, success)
    local game = type(id) == "string" and games[id]
    if not game or game.source ~= source or game.state ~= "playing" then
        -- An answer nobody asked for. Their own client-side games never come here.
        return note(source, `answered a game that isn't theirs or isn't on ({tostring(id)})`)
    end
    if success == true and now() - game.startedAt < game.min then
        note(source, `won {game.name} in {string.format("%.2f", now() - game.startedAt)} s, faster than anybody can: counted as lost`)
        success = false
    end
    finish(id, success == true)
end)

on("player_left", function(p)
    local source = if type(p) == "table" then p.id else p
    local id = playing[source]
    if id then
        finish(id, false)
    end
end)

set_interval(1000, function()
    local t = now()
    for id, game in games do
        if game.state == "playing" then
            if t - game.startedAt > game.limit then
                finish(id, false)
            end
        elseif t - game.endedAt > 120 then
            -- Results are kept two minutes.
            games[id] = nil
        end
    end
end)
