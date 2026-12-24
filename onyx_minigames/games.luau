-- The games there are, for both sides. Created by BlckPhantom
-- time: how long a player gets, in ms, when the script that starts it doesn't say.
--       Keep it the same as `defaults.time` in ui/games/<name>.js.
-- min:  nobody wins faster than this, in ms. A win that comes back to the
--       server sooner counts as lost and is written down.
Games = {
    tension = { time = 30000, min = 1500 },
    echo = { time = 40000, min = 1500 },
    splice = { time = 35000, min = 1500 },
    relay = { time = 30000, min = 800 },
    lift = { time = 25000, min = 1000 },
    mirror = { time = 35000, min = 500 },
    overload = { time = 30000, min = 2000 },
    bore = { time = 30000, min = 3000 },
    reels = { time = 30000, min = 500 },
    steady = { time = 25000, min = 2000 },
    defuse = { time = 45000, min = 500 },
    sneak = { time = 30000, min = 2000 },
}

-- What a script may ask for, made safe: a known game, a table of plain options,
-- a time between 3 seconds and 10 minutes. Gives the options, or nil and why.
function Games.check(name, options)
    if type(name) ~= "string" or type(Games[name]) ~= "table" then
        return nil, "unknown_game"
    end
    if options ~= nil and type(options) ~= "table" then
        return nil, "bad_options"
    end
    local out = {}
    for key, value in options or {} do
        local kind = type(value)
        if type(key) == "string" and (kind == "number" or kind == "boolean" or kind == "string") then
            out[key] = value
        end
    end
    local time = if type(out.time) == "number" and out.time == out.time then out.time else Games[name].time
    out.time = math.clamp(time, 3000, 600000)
    return out
end
