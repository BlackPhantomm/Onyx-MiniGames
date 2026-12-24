-- The game half: shows the page, takes the mouse and keys while a game is on,
-- and gives them back. Created by BlckPhantom
--
-- From another script in the same game:
--   local id, why = call("onyx_minigames", "Start", "tension", { pins = 5 })
--   call("onyx_minigames", "Result", id)   -- "playing", "won" or "lost"
-- sdk/minigames.luau does the waiting for you.
local E = "onyx_minigames:"
local current = nil   -- { id, name, fromServer, startedAt, limit, tookAt }
local results = {}    -- id -> "won" | "lost", the last few
local order = {}
local count = 0

local function page(message)
    local ok, sent = pcall(SendNUIMessage, message)
    return ok and sent ~= false
end

local function take()
    current.tookAt = now()
    if not IsNuiFocused() and not input.overlay_busy() then
        SetNuiFocusKeepInput(false)
        SetNuiFocus(true, true)
    end
end

local function remember(id, state)
    results[id] = state
    table.insert(order, id)
    if #order > 32 then
        results[table.remove(order, 1)] = nil
    end
end

local function finish(success, tellPage)
    local was = current
    if not was then
        return
    end
    current = nil
    remember(was.id, if success then "won" else "lost")
    if tellPage then
        page({ type = "stop" })
    end
    SetNuiFocus(false, false)
    if was.froze then
        ped.set(nil)
    end
    if was.fromServer then
        net.emit(E .. "done", was.id, success == true)
    end
end

local function start(name, options, id)
    local checked, why = Games.check(name, options)
    if not checked then
        return nil, why
    end
    if current then
        return nil, "playing"
    end
    if IsNuiFocused() or input.overlay_busy() then
        return nil, "busy"
    end
    if checked.sound == nil then
        checked.sound = Config.sound
    end
    local fromServer = id ~= nil
    if not id then
        count += 1
        id = "c" .. count
    end
    if not page({ type = "start", id = id, name = name, options = checked }) then
        return nil, "no_page"
    end
    local froze = Config.freeze and checked.freeze ~= false
    if froze then
        ped.set({ frozen = true })
    end
    -- The page shows the name for a second before, and the end for a second after.
    current = { id = id, name = name, fromServer = fromServer, startedAt = now(), limit = checked.time / 1000 + 6, froze = froze }
    take()
    return id
end

provide("Start", function(name, options)
    return start(name, options)
end)

provide("Result", function(id)
    if current and current.id == id then
        return "playing"
    end
    return results[id]
end)

provide("IsPlaying", function()
    return current ~= nil
end)

-- Ends the game that is on as lost. True when there was one.
provide("Stop", function()
    if not current then
        return false
    end
    finish(false, true)
    return true
end)

local function list()
    local names = {}
    for name, game in Games do
        if type(game) == "table" then
            table.insert(names, name)
        end
    end
    table.sort(names)
    return names
end
provide("List", list)

RegisterNUICallback("done", function(data, cb)
    cb({})
    if current and type(data) == "table" and data.id == current.id then
        finish(data.success == true, false)
    end
end)

-- The server asked for a game. It gets an answer whatever happens.
net.on(E .. "start", function(id, name, options)
    if type(id) ~= "string" then
        return
    end
    local started = start(name, options, id)
    if not started then
        net.emit(E .. "done", id, false)
    end
end)

net.on(E .. "stop", function(id)
    if current and current.id == id then
        finish(false, true)
    end
end)

on("tick", function()
    if not current then
        return
    end
    if now() - current.startedAt > current.limit then
        -- The page never answered.
        finish(false, true)
    elseif now() - current.tookAt > 0.5 then
        -- Something else had the mouse, such as the chat: take it back after.
        take()
    end
end)

-- The page was loaded again and shows nothing.
on("nui_ready", function(again)
    if again and current then
        finish(false, false)
    end
end)
on("resource_stopping", function()
    finish(false, true)
end)

if Config.command ~= "" then
    register_command(Config.command, function(_, args)
        local name = args and args[1]
        if type(name) ~= "string" or type(Games[name]) ~= "table" then
            return ui.notify(`/{Config.command} <name>: {table.concat(list(), ", ")}`, 8000)
        end
        local id, why = start(name)
        if not id then
            ui.notify(`That can't start right now ({why}).`)
        end
    end, { help = "Try a minigame", usage = `/{Config.command} <name>` })
end
