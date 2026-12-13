-- Server side. dxDrawText in a comment must not count.
local db = dbConnect("sqlite", "data.db")
local scores = {}

--[==[
  guiCreateWindow(0, 0, 1, 1, "inside a long comment", true)
]==]

function getScore(player)
    return scores[player] or 0
end
getTopScore = getScore

addEventHandler("onPlayerJoin", root, function()
    local label = "localPlayer joined: dxDrawText()"
    dbExec(db, "INSERT INTO joins VALUES (?)", getPlayerName(source))
    triggerClientEvent(source, "onScoreSync", source, getScore(source))
    outputChatBox(label, source)
end)

local Renderer = {}
function Renderer:draw() self:dxDrawText("method calls are fine") end
Renderer.guiCreateWindow = function() end
