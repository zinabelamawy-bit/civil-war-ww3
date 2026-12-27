Imports System.Collections.Generic

Public Class Nation
    Public Property Name As String = ""
    Public Property Faction As String = ""
    Public Property Capital As String = ""
    Public Property Profile As String = ""
    Public Property Economy As Integer
    Public Property Treasury As Integer
    Public Property Stability As Integer
    Public Property PublicSupport As Integer
    Public Property Infrastructure As Integer
    Public Property Research As Integer
    Public Property PopulationMillions As Integer
    Public Property Relations As New Dictionary(Of String, Integer)(StringComparer.Ordinal)
End Class

Public Class GameState
    Public Property Turn As Integer = 1
    Public Property PlayerNation As String = ""
    Public Property Nations As New List(Of Nation)
    Public Property EventLog As New List(Of String)
    Public Property IsComplete As Boolean
    Public Property Ending As String = ""
End Class

Public Class ActionResult
    Public Sub New(succeeded As Boolean, message As String)
        Me.Succeeded = succeeded
        Me.Message = message
    End Sub

    Public Property Succeeded As Boolean
    Public Property Message As String
End Class

Public NotInheritable Class NationCatalog
    Private Sub New()
    End Sub

    Public Shared Function CreateNations() As List(Of Nation)
        Dim nations As New List(Of Nation) From {
            New Nation With {
                .Name = "Aster Republic",
                .Faction = "Northern Alliance",
                .Capital = "Northport",
                .Profile = "A mature industrial economy focused on trade, public services, and regional cooperation.",
                .Economy = 68,
                .Treasury = 90,
                .Stability = 67,
                .PublicSupport = 61,
                .Infrastructure = 72,
                .Research = 24,
                .PopulationMillions = 42
            },
            New Nation With {
                .Name = "Solara Federation",
                .Faction = "Southern Federation",
                .Capital = "Sol City",
                .Profile = "A fast-growing federation investing in transport links, education, and regional development.",
                .Economy = 61,
                .Treasury = 105,
                .Stability = 63,
                .PublicSupport = 66,
                .Infrastructure = 57,
                .Research = 19,
                .PopulationMillions = 58
            },
            New Nation With {
                .Name = "Vesper Union",
                .Faction = "Eastern Coalition",
                .Capital = "New Vesper",
                .Profile = "A technology-minded union balancing rapid innovation with domestic consensus.",
                .Economy = 72,
                .Treasury = 76,
                .Stability = 58,
                .PublicSupport = 55,
                .Infrastructure = 64,
                .Research = 35,
                .PopulationMillions = 51
            },
            New Nation With {
                .Name = "Calder Commonwealth",
                .Faction = "Western Union",
                .Capital = "Calder Bay",
                .Profile = "A diplomatic trading nation known for convening talks and financing shared infrastructure.",
                .Economy = 65,
                .Treasury = 112,
                .Stability = 71,
                .PublicSupport = 69,
                .Infrastructure = 68,
                .Research = 28,
                .PopulationMillions = 36
            }
        }

        For Each nation In nations
            For Each other In nations
                If Not String.Equals(nation.Name, other.Name, StringComparison.Ordinal) Then
                    nation.Relations(other.Name) = 50
                End If
            Next
        Next

        Return nations
    End Function
End Class
