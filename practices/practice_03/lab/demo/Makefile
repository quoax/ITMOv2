.PHONY: test serve e2e frontend-install frontend-build frontend-test
test:
	python3 -m unittest -v
frontend-install:
	cd frontend && npm install
frontend-build:
	cd frontend && npm run build
frontend-test:
	cd frontend && npm test
serve: frontend-build
	python3 http_server.py
e2e:
	python3 e2e_check.py && echo "Wrote results_e2e.md"
