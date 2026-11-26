@echo off
echo NPM PUBLISH
echo Before continuing, ensure that:
echo - you are logged in (npm whoami)
echo - you have successfully rebuilt all the libraries (npm run...)
pause

cd .\dist\myrmidon\iconclass-api
call npm publish --access=public
cd ..\..\..
pause

cd .\dist\myrmidon\iconclass-builder
call npm publish --access=public
cd ..\..\..
pause

cd .\dist\myrmidon\iconclass-parser
call npm publish --access=public
cd ..\..\..
pause

cd .\dist\myrmidon\iconclass-ui
call npm publish --access=public
cd ..\..\..
pause
