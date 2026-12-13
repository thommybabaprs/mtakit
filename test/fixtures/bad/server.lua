local function secret()
    return 42
end

addEventHandler("onResourceStart", resourceRoot, function()
    dxDrawText("server cannot draw", 0, 0)
    outputChatBox("hi", localPlayer)
end)
