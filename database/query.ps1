$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$request = [Console]::In.ReadToEnd() | ConvertFrom-Json
$connection = [System.Data.SqlClient.SqlConnection]::new($request.connection)
try {
    $connection.Open()
    $command = $connection.CreateCommand()
    $command.CommandText = $request.sql
    foreach ($property in $request.parameters.PSObject.Properties) {
        $parameter = $command.Parameters.Add('@' + $property.Name, [Data.SqlDbType]::NVarChar, -1)
        $parameter.Value = if ($null -eq $property.Value) { [DBNull]::Value } else { [string]$property.Value }
    }
    $reader = $command.ExecuteReader()
    $rows = [Collections.Generic.List[object]]::new()
    while ($reader.Read()) {
        $row = [ordered]@{}
        for ($index = 0; $index -lt $reader.FieldCount; $index++) {
            $row[$reader.GetName($index)] = if ($reader.IsDBNull($index)) { $null } else { $reader.GetValue($index) }
        }
        $rows.Add($row)
    }
    ConvertTo-Json -InputObject ($rows.ToArray()) -Compress -Depth 5
} finally {
    $connection.Dispose()
}
