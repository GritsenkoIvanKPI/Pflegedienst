<?php
require __DIR__ . '/lib.php';
header('Content-Type: application/xml; charset=utf-8');
echo cms_sitemap(cms_daten());
