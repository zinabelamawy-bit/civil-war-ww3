Imports System
Imports System.IO
Imports System.Text.Json

Public NotInheritable Class GameSaveStore
    Private Sub New()
    End Sub

    Public Shared ReadOnly Property SavePath As String
        Get
            Return Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "CivilWarWW3",
                "campaign.json")
        End Get
    End Property

    Public Shared Sub Save(state As GameState, Optional filePath As String = Nothing)
        If state Is Nothing Then Throw New ArgumentNullException(NameOf(state))
        Dim targetPath = If(String.IsNullOrWhiteSpace(filePath), SavePath, filePath)
        Dim saveDirectory = Path.GetDirectoryName(targetPath)
        If String.IsNullOrEmpty(saveDirectory) Then Throw New InvalidOperationException("The save directory could not be determined.")
        Directory.CreateDirectory(saveDirectory)
        Dim options As New JsonSerializerOptions With {.WriteIndented = True}
        File.WriteAllText(targetPath, JsonSerializer.Serialize(state, options))
    End Sub

    Public Shared Function Load(Optional filePath As String = Nothing) As GameState
        Dim targetPath = If(String.IsNullOrWhiteSpace(filePath), SavePath, filePath)
        If Not File.Exists(targetPath) Then Throw New FileNotFoundException("No saved campaign was found.", targetPath)
        Dim state = JsonSerializer.Deserialize(Of GameState)(File.ReadAllText(targetPath))
        If state Is Nothing OrElse state.Nations Is Nothing OrElse
           Not state.Nations.Exists(Function(nation) nation.Name = state.PlayerNation) Then
            Throw New InvalidDataException("The saved campaign is incomplete or invalid.")
        End If
        Return state
    End Function
End Class
