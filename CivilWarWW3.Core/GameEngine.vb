Imports System
Imports System.Linq

Public NotInheritable Class GameEngine
    Private ReadOnly _random As Random

    Public Sub New(state As GameState, Optional randomSource As Random = Nothing)
        If state Is Nothing Then Throw New ArgumentNullException(NameOf(state))
        Me.State = state
        _random = If(randomSource, New Random())
    End Sub

    Public Property State As GameState

    Public ReadOnly Property Player As Nation
        Get
            Dim nation = State.Nations.FirstOrDefault(Function(item) item.Name = State.PlayerNation)
            If nation Is Nothing Then Throw New InvalidOperationException("The selected player nation is missing.")
            Return nation
        End Get
    End Property

    Public Shared Function StartCampaign(playerNationName As String) As GameState
        Dim nations = NationCatalog.CreateNations()
        If Not nations.Any(Function(item) item.Name = playerNationName) Then
            Throw New ArgumentException("Choose a nation from the fictional nation list.", NameOf(playerNationName))
        End If

        Dim state As New GameState With {
            .Turn = 1,
            .PlayerNation = playerNationName,
            .Nations = nations
        }
        state.EventLog.Add("Turn 1 — The government receives a briefing on a fictional international crisis. Negotiations remain possible.")
        Return state
    End Function

    Public Function InvestInfrastructure() As ActionResult
        If Not CanAct() Then Return ClosedCampaign()
        If Not TrySpend(22) Then Return InsufficientFunds()

        Player.Infrastructure = Clamp(Player.Infrastructure + 5)
        Player.Economy = Clamp(Player.Economy + 2)
        Player.PublicSupport = Clamp(Player.PublicSupport + 1)
        Return Success("Infrastructure program funded: infrastructure +5, economy +2, public support +1.")
    End Function

    Public Function FundPublicServices() As ActionResult
        If Not CanAct() Then Return ClosedCampaign()
        If Not TrySpend(16) Then Return InsufficientFunds()

        Player.Stability = Clamp(Player.Stability + 5)
        Player.PublicSupport = Clamp(Player.PublicSupport + 4)
        Return Success("Public services expanded: stability +5, public support +4.")
    End Function

    Public Function FundResearch() As ActionResult
        If Not CanAct() Then Return ClosedCampaign()
        If Not TrySpend(20) Then Return InsufficientFunds()

        Player.Research = Clamp(Player.Research + 8)
        Player.Economy = Clamp(Player.Economy + 1)
        Return Success("Research grants awarded: research +8, economy +1.")
    End Function

    Public Function ImproveRelations(targetNation As String) As ActionResult
        If Not CanAct() Then Return ClosedCampaign()
        If String.IsNullOrWhiteSpace(targetNation) OrElse Not Player.Relations.ContainsKey(targetNation) Then
            Return New ActionResult(False, "Select another fictional nation first.")
        End If
        If Not TrySpend(12) Then Return InsufficientFunds()

        UpdateRelations(targetNation, 10)
        Player.Stability = Clamp(Player.Stability + 1)
        Return Success($"Dialogue with {targetNation} improved relations by 10.")
    End Function

    Public Function ProposeCooperationTreaty(targetNation As String) As ActionResult
        If Not CanAct() Then Return ClosedCampaign()
        If String.IsNullOrWhiteSpace(targetNation) OrElse Not Player.Relations.ContainsKey(targetNation) Then
            Return New ActionResult(False, "Select another fictional nation first.")
        End If
        If Not TrySpend(24) Then Return InsufficientFunds()

        UpdateRelations(targetNation, 18)
        Player.Economy = Clamp(Player.Economy + 2)
        Return Success($"A fictional cooperation treaty with {targetNation} was signed: relations +18, economy +2.")
    End Function

    Public Function ApplyPolicy(policy As String) As ActionResult
        If Not CanAct() Then Return ClosedCampaign()

        Select Case policy
            Case "Open Dialogue"
                If Not TrySpend(14) Then Return InsufficientFunds()
                Player.Stability = Clamp(Player.Stability + 5)
                Player.PublicSupport = Clamp(Player.PublicSupport + 2)
                For Each target In Player.Relations.Keys.ToArray()
                    UpdateRelations(target, 2)
                Next
                Return Success("An open-dialogue initiative improved stability and relations.")
            Case "Green Infrastructure"
                If Not TrySpend(20) Then Return InsufficientFunds()
                Player.Infrastructure = Clamp(Player.Infrastructure + 3)
                Player.Economy = Clamp(Player.Economy + 4)
                Return Success("A sustainable infrastructure program improved development.")
            Case "Economic Resilience"
                If Not TrySpend(18) Then Return InsufficientFunds()
                Player.Economy = Clamp(Player.Economy + 5)
                Player.Stability = Clamp(Player.Stability + 2)
                Return Success("A resilience package strengthened the economy and stability.")
            Case Else
                Return New ActionResult(False, "That policy is not available.")
        End Select
    End Function

    Public Function EndTurn() As ActionResult
        If Not CanAct() Then Return ClosedCampaign()

        State.Turn += 1
        For Each nation In State.Nations
            Dim income = Math.Max(3, nation.Economy \ 12 + nation.Infrastructure \ 20)
            nation.Treasury += income
            nation.Economy = Clamp(nation.Economy + Math.Max(1, nation.Infrastructure \ 30))
            If nation.Treasury >= 8 Then
                nation.Stability = Clamp(nation.Stability + 1)
            Else
                nation.Stability = Clamp(nation.Stability - 2)
            End If
            nation.Treasury = Math.Max(0, nation.Treasury - 5)
        Next

        ApplyWorldEvent()
        EvaluateCampaign()
        Return Success($"Turn {State.Turn} began. National income, expenses, and political indicators were updated.")
    End Function

    Private Sub ApplyWorldEvent()
        Dim eventText As String
        Select Case _random.Next(4)
            Case 0
                Player.Economy = Clamp(Player.Economy + 2)
                UpdateAllRelations(1)
                eventText = "A regional trade forum opens new channels for cooperation. Economy +2; relations +1."
            Case 1
                Player.Stability = Clamp(Player.Stability + 2)
                Player.PublicSupport = Clamp(Player.PublicSupport + 2)
                eventText = "A civic partnership expands access to public services. Stability +2; support +2."
            Case 2
                Player.Treasury = Math.Max(0, Player.Treasury - 6)
                Player.Economy = Clamp(Player.Economy - 1)
                eventText = "A temporary supply disruption strains public finances. Treasury -6; economy -1."
            Case Else
                Player.Research = Clamp(Player.Research + 3)
                eventText = "A university consortium shares a scientific breakthrough. Research +3."
        End Select
        State.EventLog.Insert(0, $"Turn {State.Turn} — {eventText}")
        If State.EventLog.Count > 30 Then State.EventLog.RemoveAt(State.EventLog.Count - 1)
    End Sub

    Private Sub EvaluateCampaign()
        If Player.Stability <= 5 Then
            State.IsComplete = True
            State.Ending = "Institutional crisis: public confidence fell too low to sustain the government."
        ElseIf State.Turn >= 20 Then
            Dim averageRelations = CInt(Math.Round(Player.Relations.Values.Average()))
            If averageRelations >= 75 Then
                State.Ending = "Diplomatic victory: sustained dialogue produced a durable regional settlement."
            ElseIf Player.Stability >= 78 Then
                State.Ending = "Stability victory: institutions and public services remained resilient."
            ElseIf Player.Economy >= 85 AndAlso Player.Infrastructure >= 75 Then
                State.Ending = "Development victory: long-term investment created a resilient, connected economy."
            Else
                State.Ending = "Negotiated conclusion: the crisis eased, but the world remains politically divided."
            End If
            State.IsComplete = True
        End If

        If State.IsComplete Then State.EventLog.Insert(0, $"Campaign ending — {State.Ending}")
    End Sub

    Private Sub UpdateRelations(targetNation As String, change As Integer)
        Player.Relations(targetNation) = Clamp(Player.Relations(targetNation) + change)
        Dim otherNation = State.Nations.First(Function(item) item.Name = targetNation)
        If otherNation.Relations.ContainsKey(Player.Name) Then
            otherNation.Relations(Player.Name) = Clamp(otherNation.Relations(Player.Name) + change)
        End If
    End Sub

    Private Sub UpdateAllRelations(change As Integer)
        For Each target In Player.Relations.Keys.ToArray()
            UpdateRelations(target, change)
        Next
    End Sub

    Private Function TrySpend(amount As Integer) As Boolean
        If Player.Treasury < amount Then Return False
        Player.Treasury -= amount
        Return True
    End Function

    Private Function CanAct() As Boolean
        Return Not State.IsComplete
    End Function

    Private Shared Function Clamp(value As Integer) As Integer
        Return Math.Clamp(value, 0, 100)
    End Function

    Private Shared Function Success(message As String) As ActionResult
        Return New ActionResult(True, message)
    End Function

    Private Shared Function InsufficientFunds() As ActionResult
        Return New ActionResult(False, "The treasury cannot cover that program. Advance a turn or choose a lower-cost action.")
    End Function

    Private Shared Function ClosedCampaign() As ActionResult
        Return New ActionResult(False, "This campaign has ended. Start a new campaign to continue.")
    End Function
End Class
