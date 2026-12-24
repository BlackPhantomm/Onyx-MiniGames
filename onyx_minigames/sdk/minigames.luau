-- Onyx Minigames for script authors. Copy this file into your resource and list
-- it before your own scripts:
--
--   client_scripts = ["minigames.luau", "client.luau"]
--   server_scripts = ["minigames.luau", "server.luau"]
--
-- In the game (nothing leaves the player's PC):
--   Minigames.Start("tension", { pins = 5 }, function(won) ... end)
--
-- On the server (use this one before you give anything):
--   Minigames.Start(source, "tension", { pins = 5 }, function(won) ... end)
--
-- Both give true when the game started, or nil and why: "unknown_game",
-- "bad_options", "playing", "busy", "no_page", "not_running".
-- Created by BlckPhantom
Minigames = {}

local waiting = {} -- id -> fn

local function ask(name, ...)
    local ok, a, b = pcall(call, "onyx_minigames", name, ...)
    if not ok then
        return nil, "not_running"
    end
    return a, b
end

local function look()
    for id, fn in waiting do
        local state = ask("Result", id)
        if state ~= "playing" then
            waiting[id] = nil
            fn(state == "won")
        end
    end
end

if CLIENT then
    function Minigames.Start(name, options, fn)
        local id, why = ask("Start", name, options)
        if not id then
            return nil, why
        end
        if fn then
            waiting[id] = fn
        end
        return true
    end

    function Minigames.IsPlaying()
        return ask("IsPlaying") == true
    end

    function Minigames.Stop()
        return ask("Stop") == true
    end

    on("tick", function()
        if next(waiting) then
            look()
        end
    end)
end

if SERVER then
    function Minigames.Start(source, name, options, fn)
        local id, why = ask("Start", source, name, options)
        if not id then
            return nil, why
        end
        if fn then
            waiting[id] = fn
        end
        return true
    end

    function Minigames.IsPlaying(source)
        return ask("IsPlaying", source) == true
    end

    function Minigames.Stop(source)
        return ask("Stop", source) == true
    end

    set_interval(100, function()
        if next(waiting) then
            look()
        end
    end)
end
