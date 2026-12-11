$allFiles = Get-ChildItem "D:\projects\pbkv1\frontend\src" -Recurse -Include "*.ts","*.tsx","*.css"
$count = 0
foreach ($f in $allFiles) {
    $c = [System.IO.File]::ReadAllText($f.FullName)
    if ($c -match "TechTutor") {
        $new = $c -replace "TechTutor AI", "TechDiagnose AI" -replace "TechTutor", "TechDiagnose" -replace "techtutor:", "techdiagnose:"
        [System.IO.File]::WriteAllText($f.FullName, $new, [System.Text.Encoding]::UTF8)
        $count++
        Write-Host "updated: $($f.Name)"
    }
}

# backend files
$backendFiles = Get-ChildItem "D:\projects\pbkv1\backend\src" -Recurse -Include "*.ts"
foreach ($f in $backendFiles) {
    $c = [System.IO.File]::ReadAllText($f.FullName)
    if ($c -match "TechTutor") {
        $new = $c -replace "TechTutor AI", "TechDiagnose AI" -replace "TechTutor", "TechDiagnose"
        [System.IO.File]::WriteAllText($f.FullName, $new, [System.Text.Encoding]::UTF8)
        $count++
        Write-Host "updated backend: $($f.Name)"
    }
}

# index.html & manifest & sw.js
$staticFiles = @(
    "D:\projects\pbkv1\frontend\index.html",
    "D:\projects\pbkv1\frontend\public\manifest.webmanifest",
    "D:\projects\pbkv1\frontend\public\sw.js"
)
foreach ($f in $staticFiles) {
    if (Test-Path $f) {
        $c = [System.IO.File]::ReadAllText($f)
        if ($c -match "TechTutor") {
            $new = $c -replace "TechTutor AI", "TechDiagnose AI" -replace "TechTutor", "TechDiagnose"
            [System.IO.File]::WriteAllText($f, $new, [System.Text.Encoding]::UTF8)
            $count++
            Write-Host "updated static: $(Split-Path $f -Leaf)"
        }
    }
}

Write-Host "DONE — total $count files updated"
