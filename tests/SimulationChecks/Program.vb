Imports System
Imports System.IO
Imports CivilWarWW3.Core

Module Program
    Private _checks As Integer

    Sub Main()
        Try
            StartingCampaignCreatesFictionalNations()
            EconomicActionsRespectBudget()
            DiplomacyIsReciprocalAndBounded()
            CampaignSaveRoundTrips()
            CampaignEndsAtTurnTwenty()
            Console.WriteLine($"Simulation checks passed: {_checks}")
        Catch ex As Exception
            Console.Error.WriteLine(ex.Message)
            Environment.ExitCode = 1
        End Try
    End Sub

    Private Sub StartingCampaignCreatesFictionalNations()
        Dim state = GameEngine.StartCampaign("Aster Republic")
        Assert(state.Turn = 1, "A new campaign should start on turn one.")
        Assert(state.Nations.Count = 4, "A new campaign should include four fictional nations.")
        Assert(state.Nations.Find(Function(nation) nation.Name = state.PlayerNation) IsNot Nothing,
               "The selected player nation must exist.")
        Assert(state.EventLog.Count = 1, "The campaign should start with an introductory report.")

        Dim invalidSelectionRejected = False
        Try
            GameEngine.StartCampaign("Real-world country")
        Catch ex As ArgumentException
            invalidSelectionRejected = True
        End Try
        Assert(invalidSelectionRejected, "Unknown nation names should be rejected.")
    End Sub

    Private Sub EconomicActionsRespectBudget()
        Dim engine As New GameEngine(GameEngine.StartCampaign("Solara Federation"), New Random(1))
        Dim player = engine.Player
        Dim originalTreasury = player.Treasury
        Dim serviceResult = engine.FundPublicServices()
        Assert(serviceResult.Succeeded, "Public services should be fundable with sufficient treasury.")
        Assert(player.Treasury = originalTreasury - 16, "Public services should deduct their stated cost.")
        Assert(player.Stability = 68, "Public services should improve stability.")

        player.Treasury = 0
        Dim researchBefore = player.Research
        Dim failedResult = engine.FundResearch()
        Assert(Not failedResult.Succeeded, "An unfunded research program should fail.")
        Assert(player.Research = researchBefore, "A failed action must not change research progress.")
        Assert(player.Treasury = 0, "A failed action must not create a negative treasury.")
    End Sub

    Private Sub DiplomacyIsReciprocalAndBounded()
        Dim engine As New GameEngine(GameEngine.StartCampaign("Vesper Union"), New Random(2))
        Dim player = engine.Player
        Dim target = "Calder Commonwealth"
        player.Relations(target) = 96
        Dim counterpart = engine.State.Nations.Find(Function(nation) nation.Name = target)
        Dim result = engine.ImproveRelations(target)

        Assert(result.Succeeded, "Diplomatic dialogue should succeed when funded.")
        Assert(player.Relations(target) = 100, "Relations must be capped at 100.")
        Assert(counterpart.Relations(player.Name) = 60, "A relationship improvement should be reciprocal.")
    End Sub

    Private Sub CampaignEndsAtTurnTwenty()
        Dim engine As New GameEngine(GameEngine.StartCampaign("Calder Commonwealth"), New Random(3))
        For turn = 1 To 19
            engine.EndTurn()
        Next
        Assert(engine.State.Turn = 20, "Ending a turn should advance the campaign clock.")
        Assert(engine.State.IsComplete, "The campaign should resolve after twenty turns.")
        Assert(Not String.IsNullOrWhiteSpace(engine.State.Ending), "The campaign should report an ending.")

        Dim result = engine.EndTurn()
        Assert(Not result.Succeeded, "Actions should be rejected after the campaign ends.")
        Assert(engine.State.Turn = 20, "A completed campaign must not advance further.")
    End Sub

    Private Sub CampaignSaveRoundTrips()
        Dim temporaryDirectory = Path.Combine(Path.GetTempPath(), $"civil-war-ww3-{Guid.NewGuid():N}")
        Dim saveFile = Path.Combine(temporaryDirectory, "campaign.json")
        Try
            Dim state = GameEngine.StartCampaign("Aster Republic")
            state.Turn = 7
            state.Nations(0).Treasury = 123
            GameSaveStore.Save(state, saveFile)

            Dim restored = GameSaveStore.Load(saveFile)
            Assert(restored.Turn = 7, "Saving and loading should preserve the current turn.")
            Assert(restored.PlayerNation = "Aster Republic", "Saving and loading should preserve the player nation.")
            Assert(restored.Nations(0).Treasury = 123, "Saving and loading should preserve national resources.")
            Assert(restored.Nations(0).Relations("Solara Federation") = 50, "Saving and loading should preserve diplomacy.")
        Finally
            If File.Exists(saveFile) Then File.Delete(saveFile)
            If Directory.Exists(temporaryDirectory) Then Directory.Delete(temporaryDirectory)
        End Try
    End Sub

    Private Sub Assert(condition As Boolean, message As String)
        If Not condition Then Throw New InvalidOperationException(message)
        _checks += 1
    End Sub
End Module
