---
title: Large text files with PowerShell
description: Splitting large files for processing
date: 2019-02-06 16:22:15 -0200
tags:
  - PowerShell
  - Files
---

Dealing with huge text files can be a bit hard or slow, but we can make it easier with a few PowerShell functions

## Count lines

Replace `<caminho do arquivo>` (file path)

```powershell
$nlines = 0;
$file = '<caminho do arquivo>'
gc $file -read 1000 | % { $nlines += $_.Length };
[string]::Format("{0} has {1} lines", $file, $nlines)
```

## Split files by number of lines

Splitting a large file so the parts can be processed individually makes the process easier and lets you track progress
Replacing `<caminho do arquivo>` (file path) and `<quantidade de linhas>` (number of lines), the code generates `out_<number>.txt` until the end of the text

```powershell
$i=0; Get-Content '<caminho do arquivo>' -ReadCount <quantidade de linhas> | %{$i++; $_ | Out-File out_$i.txt}
```

In Portuguese we have lots of different characters and accents, so we need to set an encoding to avoid problems. In the example I am using UTF8, but the options are **ASCII**, **BigEndianUnicode**, **OEM**, **String**, **Unicode**, **UTF7**, **UTF8**, **UTF8BOM**, **UF8NoBOM**, **UTF32** and **Unknown**

```powershell
$i=0; Get-Content '<caminho do arquivo>' -Encoding "UTF8" -ReadCount <quantidade de linhas> | %{$i++; $_ | Out-File -Encoding "UTF8" out_$i.csv}
```

## Add a header to the files

When working with databases in text files we should add a header to make handling the files easier
We can add a fixed header with the code below, replacing `<caminho do arquivo>` (file path) and `<texto do cabeçalho>` (header text)

```powershell
$textfile = '<caminho do arquivo>'
$header = '<texto do cabeçalho>'
$($header; Get-Content $textfile) | Set-Content $textfile
```

Or we can add it from a file containing the header, with the code below, replacing `<caminho do arquivo>` (file path) and `<caminho do arquivo cabeçalho>` (header file path)

```powershell
$textfile = '<caminho do arquivo>'
$headerfile = '<caminho do arquivo cabeçalho>'
$(Get-Content $headerfile; Get-Content $textfile) | Set-Content $textfile
```

## Split the lines keeping the header

Adding `$header = Get-Content $file -First 1` to capture the header on the first line and `$(If ($i -ne 1) {$header} Else {$null})` to add the header to every file after the first one
With the code below, replacing `<caminho do arquivo>` (file path) and `<quantidade de linhas>` (number of lines)

```powershell
$file = '<caminho do arquivo>'
$qtd_lines = <quantidade de linhas>
$header = Get-Content $file -First 1
$i=0; Get-Content $file -Encoding "UTF8" -ReadCount $qtd_lines | %{$i++; $($(If ($i -ne 1) {$header} Else {$null}); $_) | Out-File -Encoding "UTF8" out_$i.csv}
```

## References

[Get-Content - Microsoft](https://docs.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-content)
