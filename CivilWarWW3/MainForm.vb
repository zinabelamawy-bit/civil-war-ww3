Imports System
Imports System.Drawing
Imports System.IO
Imports System.Linq
Imports System.Windows.Forms
Imports CivilWarWW3.Core

Public Class MainForm
    Inherits Form

    Private ReadOnly _workspace As New Panel()
    Private ReadOnly _turnLabel As New Label()
    Private ReadOnly _statusLabel As New Label()
    Private ReadOnly _saveButton As New Button()
    Private ReadOnly _loadButton As New Button()
    Private ReadOnly _endTurnButton As New Button()
    Private _engine As GameEngine
    Private _nationPicker As ComboBox
    Private _selectedTabIndex As Integer

    Private Shared ReadOnly BackgroundColor As Color = Color.FromArgb(16, 22, 32)
    Private Shared ReadOnly PanelColor As Color = Color.FromArgb(26, 35, 49)
    Private Shared ReadOnly AccentColor As Color = Color.FromArgb(74, 143, 226)
    Private Shared ReadOnly TextColor As Color = Color.FromArgb(231, 238, 247)
    Private Shared ReadOnly MutedColor As Color = Color.FromArgb(159, 174, 193)

    Public Sub New()
        Text = "Civil War WW3 — A Fictional Strategy Game"
        StartPosition = FormStartPosition.CenterScreen
        MinimumSize = New Size(980, 680)
        Size = New Size(1280, 850)
        BackColor = BackgroundColor
        ForeColor = TextColor
        Font = New Font("Segoe UI", 10.0F, FontStyle.Regular)

        BuildShell()
        ShowStartScreen()
    End Sub

    Private Sub BuildShell()
        Dim header As New Panel With {
            .Dock = DockStyle.Top,
            .Height = 68,
            .BackColor = PanelColor,
            .Padding = New Padding(20, 10, 18, 10)
        }
        Dim title As New Label With {
            .Text = "CIVIL WAR WW3",
            .AutoSize = True,
            .Font = New Font("Segoe UI Semibold", 15.0F, FontStyle.Bold),
            .ForeColor = TextColor,
            .Location = New Point(20, 21)
        }
        header.Controls.Add(title)
        _turnLabel.AutoSize = True
        _turnLabel.ForeColor = AccentColor
        _turnLabel.Font = New Font("Segoe UI Semibold", 9.0F, FontStyle.Bold)
        _turnLabel.Location = New Point(250, 25)
        _turnLabel.Visible = False
        header.Controls.Add(_turnLabel)

        Dim buttons As New FlowLayoutPanel With {
            .Dock = DockStyle.Right,
            .Width = 520,
            .FlowDirection = FlowDirection.LeftToRight,
            .WrapContents = False,
            .Padding = New Padding(0, 7, 0, 0)
        }
        Dim newButton = MakeButton("New campaign", False)
        AddHandler newButton.Click, Sub() BeginNewCampaignSetup()
        buttons.Controls.Add(newButton)

        _loadButton.Text = "Load"
        StyleButton(_loadButton, False)
        _loadButton.Enabled = File.Exists(GameSaveStore.SavePath)
        AddHandler _loadButton.Click, Sub() LoadCampaign()
        buttons.Controls.Add(_loadButton)

        _saveButton.Text = "Save"
        StyleButton(_saveButton, False)
        _saveButton.Enabled = False
        AddHandler _saveButton.Click, Sub() SaveCampaign()
        buttons.Controls.Add(_saveButton)

        _endTurnButton.Text = "End turn  ›"
        StyleButton(_endTurnButton, True)
        _endTurnButton.Enabled = False
        AddHandler _endTurnButton.Click, Sub() EndTurn()
        buttons.Controls.Add(_endTurnButton)
        header.Controls.Add(buttons)
        Controls.Add(header)

        Dim statusBar As New Panel With {
            .Dock = DockStyle.Bottom,
            .Height = 32,
            .BackColor = PanelColor,
            .Padding = New Padding(18, 5, 18, 4)
        }
        _statusLabel.Dock = DockStyle.Fill
        _statusLabel.Text = "A fictional political and economic strategy simulation."
        _statusLabel.ForeColor = MutedColor
        _statusLabel.Font = New Font("Segoe UI", 9.0F)
        statusBar.Controls.Add(_statusLabel)
        Controls.Add(statusBar)

        _workspace.Dock = DockStyle.Fill
        _workspace.Padding = New Padding(24)
        Controls.Add(_workspace)
    End Sub

    Private Sub ShowStartScreen()
        _engine = Nothing
        _turnLabel.Visible = False
        _saveButton.Enabled = False
        _endTurnButton.Enabled = False
        _workspace.Controls.Clear()

        Dim layout As New TableLayoutPanel With {
            .Dock = DockStyle.Fill,
            .ColumnCount = 1,
            .RowCount = 1,
            .BackColor = BackgroundColor
        }
        layout.ColumnStyles.Add(New ColumnStyle(SizeType.Percent, 100.0F))
        layout.RowStyles.Add(New RowStyle(SizeType.Percent, 100.0F))

        Dim card As New Panel With {
            .Size = New Size(660, 510),
            .BackColor = PanelColor,
            .Padding = New Padding(32),
            .Anchor = AnchorStyles.None
        }
        Dim content As New FlowLayoutPanel With {
            .Dock = DockStyle.Fill,
            .FlowDirection = FlowDirection.TopDown,
            .WrapContents = False,
            .AutoScroll = True
        }

        content.Controls.Add(New Label With {
            .Text = "FICTIONAL GLOBAL STRATEGY",
            .AutoSize = True,
            .ForeColor = AccentColor,
            .Font = New Font("Segoe UI Semibold", 9.0F, FontStyle.Bold),
            .Margin = New Padding(0, 4, 0, 12)
        })
        content.Controls.Add(New Label With {
            .Text = "A world at a crossroads.",
            .AutoSize = True,
            .ForeColor = TextColor,
            .Font = New Font("Segoe UI Semibold", 24.0F, FontStyle.Bold),
            .Margin = New Padding(0, 0, 0, 12)
        })
        content.Controls.Add(New Label With {
            .Text = "Guide a fictional nation through a period of political uncertainty. Build a resilient economy, support your people, fund research, and negotiate a peaceful regional settlement. Every country, faction, and event in this prototype is fictional.",
            .AutoSize = False,
            .Size = New Size(580, 82),
            .ForeColor = MutedColor,
            .Font = New Font("Segoe UI", 11.0F),
            .Margin = New Padding(0, 0, 0, 20)
        })
        content.Controls.Add(New Label With {
            .Text = "Choose your nation",
            .AutoSize = True,
            .ForeColor = TextColor,
            .Margin = New Padding(0, 5, 0, 7)
        })

        _nationPicker = New ComboBox With {
            .DropDownStyle = ComboBoxStyle.DropDownList,
            .Width = 360,
            .BackColor = Color.FromArgb(35, 47, 64),
            .ForeColor = TextColor,
            .FlatStyle = FlatStyle.Flat
        }
        _nationPicker.DataSource = NationCatalog.CreateNations()
        _nationPicker.DisplayMember = NameOf(Nation.Name)
        content.Controls.Add(_nationPicker)

        Dim selectedNation = CType(_nationPicker.SelectedItem, Nation)
        Dim profile As New Label With {
            .Name = "nationProfile",
            .Text = $"{selectedNation.Faction}  ·  Capital: {selectedNation.Capital}{Environment.NewLine}{selectedNation.Profile}",
            .AutoSize = False,
            .Size = New Size(580, 65),
            .ForeColor = MutedColor,
            .Margin = New Padding(0, 9, 0, 18)
        }
        content.Controls.Add(profile)
        AddHandler _nationPicker.SelectedValueChanged,
            Sub()
                If _nationPicker.SelectedItem Is Nothing Then Return
                Dim nation = CType(_nationPicker.SelectedItem, Nation)
                profile.Text = $"{nation.Faction}  ·  Capital: {nation.Capital}{Environment.NewLine}{nation.Profile}"
            End Sub

        Dim actions As New FlowLayoutPanel With {
            .AutoSize = True,
            .FlowDirection = FlowDirection.LeftToRight,
            .WrapContents = False,
            .Margin = New Padding(0, 7, 0, 0)
        }
        Dim startButton = MakeButton("Begin campaign", True)
        AddHandler startButton.Click,
            Sub()
                Dim nation = TryCast(_nationPicker.SelectedItem, Nation)
                If nation IsNot Nothing Then StartCampaign(nation.Name)
            End Sub
        actions.Controls.Add(startButton)

        Dim continueButton = MakeButton("Continue saved game", False)
        continueButton.Enabled = File.Exists(GameSaveStore.SavePath)
        AddHandler continueButton.Click, Sub() LoadCampaign()
        actions.Controls.Add(continueButton)
        content.Controls.Add(actions)

        card.Controls.Add(content)
        layout.Controls.Add(card, 0, 0)
        _workspace.Controls.Add(layout)
    End Sub

    Private Sub BeginNewCampaignSetup()
        If _engine IsNot Nothing AndAlso Not _engine.State.IsComplete Then
            Dim answer = MessageBox.Show(
                "Start a new campaign? Unsaved progress in the current game will be lost.",
                "Start new campaign",
                MessageBoxButtons.YesNo,
                MessageBoxIcon.Warning)
            If answer <> DialogResult.Yes Then Return
        End If
        ShowStartScreen()
    End Sub

    Private Sub StartCampaign(nationName As String)
        _engine = New GameEngine(GameEngine.StartCampaign(nationName))
        _statusLabel.Text = $"Campaign started as {nationName}. Seek cooperation and maintain public confidence."
        RenderGameScreen(0)
    End Sub

    Private Sub SaveCampaign()
        If _engine Is Nothing Then Return
        Try
            GameSaveStore.Save(_engine.State)
            _statusLabel.Text = $"Campaign saved locally to {GameSaveStore.SavePath}"
            _loadButton.Enabled = True
        Catch ex As Exception
            MessageBox.Show($"Could not save the campaign: {ex.Message}", "Save failed", MessageBoxButtons.OK, MessageBoxIcon.Error)
        End Try
    End Sub

    Private Sub LoadCampaign()
        Try
            _engine = New GameEngine(GameSaveStore.Load())
            _statusLabel.Text = $"Loaded campaign as {_engine.Player.Name}."
            RenderGameScreen(0)
        Catch ex As Exception
            MessageBox.Show($"Could not load a campaign: {ex.Message}", "Load failed", MessageBoxButtons.OK, MessageBoxIcon.Error)
            _loadButton.Enabled = File.Exists(GameSaveStore.SavePath)
        End Try
    End Sub

    Private Sub EndTurn()
        If _engine Is Nothing Then Return
        Dim result = _engine.EndTurn()
        _statusLabel.Text = result.Message
        RenderGameScreen(_selectedTabIndex)
        If _engine.State.IsComplete Then
            MessageBox.Show(_engine.State.Ending, "Campaign conclusion", MessageBoxButtons.OK, MessageBoxIcon.Information)
        End If
    End Sub

    Private Sub RunAction(action As Func(Of ActionResult))
        If _engine Is Nothing Then Return
        Dim result = action()
        _statusLabel.Text = result.Message
        RenderGameScreen(_selectedTabIndex)
    End Sub

    Private Sub RenderGameScreen(selectedTab As Integer)
        If _engine Is Nothing Then Return
        _saveButton.Enabled = True
        _endTurnButton.Enabled = Not _engine.State.IsComplete
        _turnLabel.Text = $"TURN {_engine.State.Turn}  ·  {_engine.Player.Name}"
        _turnLabel.Visible = True

        _workspace.Controls.Clear()
        Dim tabs As New TabControl With {
            .Dock = DockStyle.Fill,
            .Font = New Font("Segoe UI", 10.0F),
            .Padding = New Point(16, 7)
        }
        tabs.TabPages.Add(CreateOverviewTab())
        tabs.TabPages.Add(CreateMapTab())
        tabs.TabPages.Add(CreateEconomyTab())
        tabs.TabPages.Add(CreateDiplomacyTab())
        tabs.TabPages.Add(CreateResearchTab())
        tabs.TabPages.Add(CreateDecisionsTab())
        If selectedTab >= 0 AndAlso selectedTab < tabs.TabPages.Count Then
            tabs.SelectedIndex = selectedTab
            _selectedTabIndex = selectedTab
        End If
        AddHandler tabs.SelectedIndexChanged, Sub() _selectedTabIndex = tabs.SelectedIndex
        _workspace.Controls.Add(tabs)
        If _engine.State.IsComplete Then _statusLabel.Text = _engine.State.Ending
    End Sub

    Private Function CreateOverviewTab() As TabPage
        Dim page = NewTab("Overview")
        Dim layout = NewContentFlow()
        page.Controls.Add(layout)
        Dim player = _engine.Player

        layout.Controls.Add(SectionTitle($"National briefing — {player.Name}"))
        layout.Controls.Add(New Label With {
            .Text = $"Capital {player.Capital}  ·  {player.Faction}  ·  Population {player.PopulationMillions} million",
            .AutoSize = True,
            .ForeColor = MutedColor,
            .Margin = New Padding(0, 0, 0, 15)
        })

        Dim metrics As New FlowLayoutPanel With {
            .AutoSize = True,
            .MaximumSize = New Size(1000, 0),
            .WrapContents = True,
            .Margin = New Padding(0, 0, 0, 12)
        }
        metrics.Controls.Add(MetricCard("Treasury", $"{player.Treasury} credits", "National budget"))
        metrics.Controls.Add(MetricCard("Economy", $"{player.Economy}/100", "Economic performance"))
        metrics.Controls.Add(MetricCard("Stability", $"{player.Stability}/100", "Institutional confidence"))
        metrics.Controls.Add(MetricCard("Public support", $"{player.PublicSupport}/100", "Government approval"))
        metrics.Controls.Add(MetricCard("Infrastructure", $"{player.Infrastructure}/100", "National development"))
        metrics.Controls.Add(MetricCard("Research", $"{player.Research}/100", "Research progress"))
        layout.Controls.Add(metrics)

        layout.Controls.Add(SectionTitle("Situation reports"))
        Dim log As New ListBox With {
            .Width = 870,
            .Height = 195,
            .BackColor = PanelColor,
            .ForeColor = TextColor,
            .BorderStyle = BorderStyle.None,
            .IntegralHeight = False,
            .Font = New Font("Segoe UI", 9.0F)
        }
        For Each entry In _engine.State.EventLog
            log.Items.Add(entry)
        Next
        layout.Controls.Add(log)
        Return page
    End Function

    Private Function CreateMapTab() As TabPage
        Dim page = NewTab("World map")
        Dim layout = NewContentFlow()
        page.Controls.Add(layout)
        layout.Controls.Add(SectionTitle("The Meridian region"))
        layout.Controls.Add(New Label With {
            .Text = "A schematic view of an entirely fictional world. Select a country to review its profile and current relations.",
            .AutoSize = True,
            .ForeColor = MutedColor,
            .Margin = New Padding(0, 0, 0, 16)
        })
        Dim regions As New FlowLayoutPanel With {.AutoSize = True, .MaximumSize = New Size(1000, 0), .WrapContents = True}
        For Each nation In _engine.State.Nations
            Dim relation = If(_engine.Player.Relations.ContainsKey(nation.Name), _engine.Player.Relations(nation.Name), 100)
            Dim card As New Panel With {
                .Size = New Size(280, 155),
                .BackColor = PanelColor,
                .Padding = New Padding(16),
                .Margin = New Padding(0, 0, 14, 14)
            }
            Dim isPlayer = nation.Name = _engine.Player.Name
            Dim relationText = If(isPlayer, "Your nation", $"Relations: {relation}/100")
            Dim details As New Label With {
                .Text = $"{nation.Name}{Environment.NewLine}{nation.Faction}  ·  Capital {nation.Capital}{Environment.NewLine}{relationText}{Environment.NewLine}Stability {nation.Stability}  ·  Economy {nation.Economy}",
                .Dock = DockStyle.Fill,
                .ForeColor = TextColor,
                .Font = New Font("Segoe UI", 10.0F)
            }
            card.Controls.Add(details)
            regions.Controls.Add(card)
        Next
        layout.Controls.Add(regions)
        Return page
    End Function

    Private Function CreateEconomyTab() As TabPage
        Dim page = NewTab("Economy")
        Dim layout = NewContentFlow()
        page.Controls.Add(layout)
        Dim player = _engine.Player
        layout.Controls.Add(SectionTitle("Economy & public investment"))
        layout.Controls.Add(New Label With {
            .Text = $"Treasury: {player.Treasury} credits. Programs are paid for immediately; income and upkeep are processed at the end of each turn.",
            .AutoSize = True,
            .ForeColor = MutedColor,
            .Margin = New Padding(0, 0, 0, 18)
        })
        layout.Controls.Add(ActionCard("Modernize infrastructure", "Cost 22 credits. Infrastructure +5, economy +2, public support +1.",
            Sub() RunAction(Function() _engine.InvestInfrastructure())))
        layout.Controls.Add(ActionCard("Expand public services", "Cost 16 credits. Stability +5 and public support +4.",
            Sub() RunAction(Function() _engine.FundPublicServices())))
        layout.Controls.Add(ActionCard("Fund research grants", "Cost 20 credits. Research +8 and economy +1.",
            Sub() RunAction(Function() _engine.FundResearch())))
        Return page
    End Function

    Private Function CreateDiplomacyTab() As TabPage
        Dim page = NewTab("Diplomacy")
        Dim layout = NewContentFlow()
        page.Controls.Add(layout)
        layout.Controls.Add(SectionTitle("Diplomacy center"))
        layout.Controls.Add(New Label With {
            .Text = "Use dialogue and cooperation agreements to improve relationships between fictional nations.",
            .AutoSize = True,
            .ForeColor = MutedColor,
            .Margin = New Padding(0, 0, 0, 12)
        })
        Dim targetPicker As New ComboBox With {
            .DropDownStyle = ComboBoxStyle.DropDownList,
            .Width = 350,
            .BackColor = Color.FromArgb(35, 47, 64),
            .ForeColor = TextColor,
            .FlatStyle = FlatStyle.Flat
        }
        targetPicker.DataSource = _engine.State.Nations.Where(Function(nation) nation.Name <> _engine.Player.Name).ToList()
        targetPicker.DisplayMember = NameOf(Nation.Name)
        layout.Controls.Add(targetPicker)
        Dim currentRelation As New Label With {.AutoSize = True, .ForeColor = MutedColor, .Margin = New Padding(0, 10, 0, 12)}
        Dim refreshRelation =
            Sub()
                Dim target = TryCast(targetPicker.SelectedItem, Nation)
                If target IsNot Nothing Then currentRelation.Text = $"Current relationship: {_engine.Player.Relations(target.Name)}/100"
            End Sub
        AddHandler targetPicker.SelectedValueChanged, Sub() refreshRelation()
        refreshRelation()
        layout.Controls.Add(currentRelation)

        Dim dialogueButton = MakeButton("Open diplomatic dialogue  ·  12 credits", True)
        AddHandler dialogueButton.Click,
            Sub()
                Dim target = TryCast(targetPicker.SelectedItem, Nation)
                If target IsNot Nothing Then RunAction(Function() _engine.ImproveRelations(target.Name))
            End Sub
        layout.Controls.Add(dialogueButton)

        Dim treatyButton = MakeButton("Sign cooperation treaty  ·  24 credits", False)
        AddHandler treatyButton.Click,
            Sub()
                Dim target = TryCast(targetPicker.SelectedItem, Nation)
                If target IsNot Nothing Then RunAction(Function() _engine.ProposeCooperationTreaty(target.Name))
            End Sub
        layout.Controls.Add(treatyButton)
        Return page
    End Function

    Private Function CreateResearchTab() As TabPage
        Dim page = NewTab("Research")
        Dim layout = NewContentFlow()
        page.Controls.Add(layout)
        layout.Controls.Add(SectionTitle("Research & development"))
        layout.Controls.Add(New Label With {
            .Text = "Civilian research supports long-term economic resilience, education, communication, health, and sustainable development.",
            .AutoSize = True,
            .ForeColor = MutedColor,
            .Margin = New Padding(0, 0, 0, 16)
        })
        Dim progress As New ProgressBar With {.Width = 650, .Height = 24, .Maximum = 100, .Value = _engine.Player.Research}
        layout.Controls.Add(progress)
        layout.Controls.Add(New Label With {.Text = $"Research progress: {_engine.Player.Research}/100", .AutoSize = True, .ForeColor = TextColor})
        layout.Controls.Add(ActionCard("Fund research grants", "Cost 20 credits. Research +8 and economy +1.",
            Sub() RunAction(Function() _engine.FundResearch())))
        Return page
    End Function

    Private Function CreateDecisionsTab() As TabPage
        Dim page = NewTab("National decisions")
        Dim layout = NewContentFlow()
        page.Controls.Add(layout)
        layout.Controls.Add(SectionTitle("National decisions"))
        layout.Controls.Add(New Label With {
            .Text = "Choose policies that balance growth, public confidence, and international cooperation.",
            .AutoSize = True,
            .ForeColor = MutedColor,
            .Margin = New Padding(0, 0, 0, 16)
        })
        layout.Controls.Add(ActionCard("Open Dialogue", "Cost 14 credits. Stability +5, support +2, and all relationships +2.",
            Sub() RunAction(Function() _engine.ApplyPolicy("Open Dialogue"))))
        layout.Controls.Add(ActionCard("Green Infrastructure", "Cost 20 credits. Infrastructure +3 and economy +4.",
            Sub() RunAction(Function() _engine.ApplyPolicy("Green Infrastructure"))))
        layout.Controls.Add(ActionCard("Economic Resilience", "Cost 18 credits. Economy +5 and stability +2.",
            Sub() RunAction(Function() _engine.ApplyPolicy("Economic Resilience"))))
        Return page
    End Function

    Private Function NewTab(title As String) As TabPage
        Return New TabPage(title) With {
            .BackColor = BackgroundColor,
            .ForeColor = TextColor,
            .Padding = New Padding(16)
        }
    End Function

    Private Function NewContentFlow() As FlowLayoutPanel
        Return New FlowLayoutPanel With {
            .Dock = DockStyle.Fill,
            .FlowDirection = FlowDirection.TopDown,
            .WrapContents = False,
            .AutoScroll = True,
            .Padding = New Padding(8)
        }
    End Function

    Private Function SectionTitle(text As String) As Label
        Return New Label With {
            .Text = text,
            .AutoSize = True,
            .ForeColor = TextColor,
            .Font = New Font("Segoe UI Semibold", 17.0F, FontStyle.Bold),
            .Margin = New Padding(0, 2, 0, 10)
        }
    End Function

    Private Function MetricCard(title As String, value As String, detail As String) As Control
        Dim card As New Panel With {
            .Size = New Size(205, 105),
            .BackColor = PanelColor,
            .Padding = New Padding(14),
            .Margin = New Padding(0, 0, 10, 10)
        }
        card.Controls.Add(New Label With {
            .Text = title.ToUpperInvariant(),
            .AutoSize = True,
            .ForeColor = MutedColor,
            .Font = New Font("Segoe UI Semibold", 8.0F, FontStyle.Bold),
            .Location = New Point(14, 13)
        })
        card.Controls.Add(New Label With {
            .Text = value,
            .AutoSize = True,
            .ForeColor = TextColor,
            .Font = New Font("Segoe UI Semibold", 16.0F, FontStyle.Bold),
            .Location = New Point(14, 36)
        })
        card.Controls.Add(New Label With {
            .Text = detail,
            .AutoSize = True,
            .ForeColor = MutedColor,
            .Font = New Font("Segoe UI", 8.5F),
            .Location = New Point(14, 72)
        })
        Return card
    End Function

    Private Function ActionCard(title As String, description As String, action As Action) As Control
        Dim card As New Panel With {
            .Size = New Size(790, 106),
            .BackColor = PanelColor,
            .Padding = New Padding(16),
            .Margin = New Padding(0, 0, 0, 12)
        }
        card.Controls.Add(New Label With {
            .Text = title,
            .AutoSize = True,
            .ForeColor = TextColor,
            .Font = New Font("Segoe UI Semibold", 11.0F, FontStyle.Bold),
            .Location = New Point(16, 13)
        })
        card.Controls.Add(New Label With {
            .Text = description,
            .AutoSize = False,
            .Size = New Size(505, 42),
            .ForeColor = MutedColor,
            .Location = New Point(16, 42)
        })
        Dim button = MakeButton("Choose", True)
        button.Location = New Point(600, 32)
        AddHandler button.Click, Sub() action()
        card.Controls.Add(button)
        Return card
    End Function

    Private Function MakeButton(text As String, emphasized As Boolean) As Button
        Dim button As New Button With {.Text = text}
        StyleButton(button, emphasized)
        Return button
    End Function

    Private Shared Sub StyleButton(button As Button, emphasized As Boolean)
        button.Size = New Size(118, 38)
        button.FlatStyle = FlatStyle.Flat
        button.FlatAppearance.BorderSize = If(emphasized, 0, 1)
        button.FlatAppearance.BorderColor = Color.FromArgb(68, 84, 105)
        button.BackColor = If(emphasized, AccentColor, PanelColor)
        button.ForeColor = TextColor
        button.Cursor = Cursors.Hand
        button.Margin = New Padding(0, 0, 8, 0)
        button.Font = New Font("Segoe UI Semibold", 9.0F, FontStyle.Bold)
    End Sub
End Class
